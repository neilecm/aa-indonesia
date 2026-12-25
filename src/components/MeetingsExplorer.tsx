"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  DAYS_EN,
  DAYS_ID,
  formatDay,
  formatTime12h,
  formatTimezoneLabel,
  getDictionaries,
  minutesUntilMeeting,
  type Locale,
} from "@/lib/i18n";
import {
  buildWhatsAppDirectUrl,
  buildWhatsAppShareUrl,
  formatMeetingWhatsAppText,
} from "@/lib/whatsapp";
import { extractPhonesFromText, normalizeZoomJoinUrl } from "@/lib/zoom";
import { VenuePhotoGallery } from "./VenuePhotoGallery";
import type { VenuePhotoItem } from "@/lib/venue-photos";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Download,
  MapPin,
  Search,
  WhatsAppIcon,
  X,
} from "./Icons";
import { JoinZoomButton, type FallbackZoomInfo } from "./JoinZoomButton";
import { MeetingMap } from "./MeetingMap";
import { MediaRenderer } from "./MediaRenderer";
import { ReportListingButton } from "./ReportListingButton";

export interface MeetingRow {
  id: string;
  title: string;
  titleId: string;
  city: string;
  dayOfWeek: number;
  time24: string;
  timezone: string;
  format: string;
  accessType: string;
  venueName: string | null;
  address: string | null;
  entryNotes: string | null;
  entryNotesId: string | null;
  lat: number | null;
  lng: number | null;
  zoomUrl: string | null;
  zoomMeetingId: string | null;
  zoomPasscode: string | null;
  contactNote: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  isPaused: boolean;
  pauseReason: string | null;
  isVerified?: boolean;
  lastConfirmedAt?: string | Date;
}

function formatCityLabel(city: string): string {
  switch (city) {
    case "jakarta":
      return "Jakarta";
    case "tangerang":
      return "BSD - Tangerang";
    case "surabaya":
      return "Surabaya";
    case "jakarta-alanon":
      return "Jakarta (Al-Anon)";
    case "bali-alanon":
      return "Bali (Al-Anon)";
    default:
      return city
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
  }
}

export function MeetingsExplorer({
  meetings,
  koiVenuePhotos,
  locale,
  initialCity = "all",
  initialMeetingId,
  canManage = false,
}: {
  meetings: MeetingRow[];
  koiVenuePhotos?: VenuePhotoItem[];
  locale: Locale;
  initialCity?: string;
  initialMeetingId?: string;
  canManage?: boolean;
}) {
  const t = getDictionaries(locale);
  const [city, setCity] = useState(initialCity);
  const [day, setDay] = useState<string>("all");
  const [format, setFormat] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<"day-time" | "time-asc" | "name-asc">("day-time");
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingRow | null>(
    () => (initialMeetingId ? meetings.find((m) => m.id === initialMeetingId) ?? null : null)
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedMeeting) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedMeeting(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedMeeting]);

  const fallbackZoom = useMemo<FallbackZoomInfo | null>(() => {
    if (!mounted) return null;
    const activeZooms = meetings
      .filter((m) => !m.isPaused && normalizeZoomJoinUrl(m.zoomUrl, m.zoomMeetingId))
      .sort(
        (a, b) =>
          minutesUntilMeeting({ ...a, isActive: true }) -
          minutesUntilMeeting({ ...b, isActive: true })
      );
    const next = activeZooms[0];
    if (!next) return null;
    const url = normalizeZoomJoinUrl(next.zoomUrl, next.zoomMeetingId);
    if (!url) return null;
    return {
      title: locale === "id" ? next.titleId : next.title,
      timeLabel: `${formatDay(next.dayOfWeek, locale)} • ${next.time24} (${formatTime12h(next.time24)})`,
      zoomUrl: url,
      zoomMeetingId: next.zoomMeetingId,
      zoomPasscode: next.zoomPasscode,
    };
  }, [meetings, locale, mounted]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = meetings.filter((m) => {
      if (city !== "all") {
        if (city === "jakarta") {
          if (m.city !== "jakarta" && m.city !== "tangerang") return false;
        } else if (city === "al-anon" || city === "bali-alanon") {
          if (m.city !== "jakarta-alanon" && m.city !== "bali-alanon") return false;
        } else if (m.city !== city) {
          return false;
        }
      }
      if (day !== "all" && m.dayOfWeek !== Number(day)) return false;
      if (format !== "all" && m.format !== format) return false;
      if (q) {
        const hay = [
          m.title,
          m.titleId,
          m.venueName ?? "",
          m.address ?? "",
          m.city,
          m.entryNotes ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "time-asc") {
        return a.time24.localeCompare(b.time24) || a.dayOfWeek - b.dayOfWeek;
      }
      if (sortBy === "name-asc") {
        const nameA = locale === "id" ? a.titleId : a.title;
        const nameB = locale === "id" ? b.titleId : b.title;
        return nameA.localeCompare(nameB);
      }
      return a.dayOfWeek - b.dayOfWeek || a.time24.localeCompare(b.time24);
    });
  }, [meetings, city, day, format, search, sortBy, locale]);

  const mapMarkers = useMemo(
    () =>
      filtered
        .filter((m) => m.lat != null && m.lng != null)
        .map((m) => ({
          id: m.id,
          title: locale === "id" ? m.titleId : m.title,
          venueName: m.venueName,
          address: m.address,
          lat: m.lat!,
          lng: m.lng!,
        })),
    [filtered, locale]
  );

  const days = locale === "id" ? DAYS_ID : DAYS_EN;
  const hasActiveFilters =
    city !== "all" || day !== "all" || format !== "all" || search.trim() !== "";

  const showKoiShowcase =
    city === "all" || city === "jakarta" || city === "tangerang";

  return (
    <div className="space-y-8">
      {/* Minimalist Schedule Shell (AA Bali inspired) */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-7">
        {/* Area Quick Pills + PDF */}
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              { value: "all", label: locale === "id" ? "Semua Area" : "All Areas" },
              { value: "jakarta", label: "Jakarta & BSD" },
              { value: "surabaya", label: "Surabaya" },
              { value: "al-anon", label: "Al-Anon (Jakarta & Bali)" },
              ...Array.from(new Set(meetings.map((m) => m.city)))
                .filter((c) => !["jakarta", "tangerang", "surabaya", "jakarta-alanon", "bali-alanon"].includes(c))
                .map((c) => ({ value: c, label: formatCityLabel(c) })),
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={city === opt.value}
                onClick={() => setCity(opt.value)}
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  city === opt.value
                    ? "bg-[#0b57d0] text-white"
                    : "bg-[#f0f4f9] text-[#444746] hover:bg-slate-200/70"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <a
            href="/api/meetings/pdf"
            download="aa-indonesia-meetings.pdf"
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0b57d0] transition hover:bg-[#f0f4f9]"
          >
            <Download strokeWidth={1.75} className="h-3.5 w-3.5" />
            <span>{t.common.downloadPdf}</span>
          </a>
        </div>

        {/* Day-of-Week Chip Bar */}
        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Meeting days">
          <button
            type="button"
            aria-pressed={day === "all"}
            onClick={() => setDay("all")}
            className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition ${
              day === "all"
                ? "bg-[#1f1f1f] text-white"
                : "border border-slate-200 bg-white text-[#444746] hover:bg-[#f0f4f9]"
            }`}
          >
            {locale === "id" ? "Semua Hari" : "All days"}
          </button>
          {days.map((d, idx) => {
            const active = day === String(idx);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={active}
                onClick={() => setDay(active ? "all" : String(idx))}
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-[#1f1f1f] text-white"
                    : "border border-slate-200 bg-white text-[#444746] hover:bg-[#f0f4f9]"
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>

        {/* Search, Format & Sort Toolbar */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#444746]"
            />
            <input
              type="search"
              aria-label={locale === "id" ? "Cari pertemuan atau lokasi" : "Search meetings or venues"}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                locale === "id"
                  ? "Cari pertemuan, lokasi (KOI Kemang), atau catatan..."
                  : "Search meetings, venues (e.g. KOI Kemang), or notes..."
              }
              className="min-h-[40px] w-full rounded-full border border-slate-200 bg-[#f8fafd] pl-9 pr-4 text-xs text-[#1f1f1f] placeholder:text-[#444746]/70 focus:border-[#0b57d0] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="min-h-[40px] rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-[#444746]"
          >
            <option value="all">{locale === "id" ? "Semua Format" : "All Formats"}</option>
            <option value="ZOOM">Zoom</option>
            <option value="IN_PERSON">{t.common.inPerson}</option>
          </select>

          <select
            aria-label="Sort meetings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "day-time" | "time-asc" | "name-asc")}
            className="min-h-[40px] rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-[#444746]"
          >
            <option value="day-time">
              {locale === "id" ? "Urutkan: Hari & Jam" : "Sort: Day & Time"}
            </option>
            <option value="time-asc">
              {locale === "id" ? "Urutkan: Paling Pagi" : "Sort: Time, earliest first"}
            </option>
            <option value="name-asc">
              {locale === "id" ? "Urutkan: Nama A–Z" : "Sort: Name, A–Z"}
            </option>
          </select>
        </div>

        {/* Results Count + Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs text-[#444746]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#1f1f1f]">
              {filtered.length}{" "}
              {locale === "id" ? "pertemuan terjadwal" : "meetings scheduled"}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setCity("all");
                  setDay("all");
                  setFormat("all");
                  setSearch("");
                }}
                className="rounded-full bg-[#f0f4f9] px-2.5 py-0.5 text-[11px] font-medium text-[#0b57d0] hover:bg-[#e8f0fe]"
              >
                {locale === "id" ? "Reset filter" : "Reset filters"}
              </button>
            )}
          </div>
          <p className="text-[11px] text-[#444746]">
            <strong className="text-[#1f1f1f]">{t.common.openMeeting}:</strong>{" "}
            {locale === "id" ? "untuk siapa saja" : "everyone welcome"} •{" "}
            <strong className="text-[#1f1f1f]">{t.common.closedMeeting}:</strong>{" "}
            {locale === "id" ? "bagi yang ingin berhenti minum" : "desire to stop drinking"}
          </p>
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-[#1f1f1f]">
              {locale === "id"
                ? "Tidak ada pertemuan yang cocok dengan filter ini."
                : "No meetings match your selected filters."}
            </p>
            <button
              type="button"
              onClick={() => {
                setCity("all");
                setDay("all");
                setFormat("all");
                setSearch("");
              }}
              className="mt-3 rounded-full bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
            >
              {locale === "id" ? "Tampilkan Semua Pertemuan" : "Show All Meetings"}
            </button>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Minimalist Schedule Table */}
            <div className="mt-2 hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                    <th scope="col" className="py-3 pr-4">
                      {locale === "id" ? "Waktu" : "Time"}
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      {locale === "id" ? "Pertemuan" : "Meeting"}
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      {locale === "id" ? "Lokasi" : "Location"}
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      {locale === "id" ? "Jenis" : "Types"}
                    </th>
                    <th scope="col" className="py-3 text-right">
                      {locale === "id" ? "Detail & Aksi" : "Actions"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((m) => {
                    const waUrl = buildWhatsAppShareUrl(formatMeetingWhatsAppText(m));
                    const phones = extractPhonesFromText(m.contactNote);
                    const title = locale === "id" ? m.titleId : m.title;

                    return (
                      <tr
                        key={m.id}
                        className="group transition hover:bg-[#f8fafd]"
                      >
                        <td className="whitespace-nowrap py-4 pr-4 align-top">
                          <div className="font-semibold text-[#1f1f1f]">
                            {m.time24}{" "}
                            <span className="text-xs font-normal text-[#444746]">
                              ({formatTime12h(m.time24)})
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#0b57d0]">
                            {formatDay(m.dayOfWeek, locale)} • {formatTimezoneLabel(m.timezone)}
                          </div>
                        </td>

                        <td className="py-4 pr-4 align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedMeeting(m)}
                            className="text-left font-semibold text-[#1f1f1f] hover:text-[#0b57d0]"
                          >
                            {title}
                          </button>
                          {m.isPaused && (
                            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700">
                              <AlertCircle strokeWidth={1.75} className="h-3 w-3" />
                              <span>{t.common.paused}</span>
                            </div>
                          )}
                          {m.zoomMeetingId && (
                            <div className="mt-1 text-xs text-[#444746]">
                              ID: {m.zoomMeetingId}
                              {m.zoomPasscode ? ` • Pass: ${m.zoomPasscode}` : ""}
                            </div>
                          )}
                          {(m.entryNotes || m.entryNotesId) && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-[#444746]">
                              {locale === "id" ? m.entryNotesId || m.entryNotes : m.entryNotes}
                            </p>
                          )}
                          {m.videoUrl && (
                            <video
                              src={m.videoUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="mt-2 max-h-44 w-full max-w-xs rounded-xl bg-black"
                            />
                          )}
                          {!m.videoUrl && m.imageUrl && (
                            <button
                              type="button"
                              onClick={() => setSelectedMeeting(m)}
                              className="mt-2 block overflow-hidden rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0b57d0]"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={m.imageUrl}
                                alt={title}
                                className="h-24 w-36 object-cover transition hover:opacity-90"
                              />
                            </button>
                          )}
                        </td>

                        <td className="py-4 pr-4 align-top">
                          <div className="font-medium text-[#1f1f1f]">
                            {m.venueName || (m.format === "ZOOM" ? t.common.zoomMeeting : "—")}
                          </div>
                          <div className="text-xs text-[#444746]">
                            {formatCityLabel(m.city)}
                            {m.address ? ` • ${m.address}` : ""}
                          </div>
                        </td>

                        <td className="py-4 pr-4 align-top">
                          <div className="flex flex-wrap gap-1">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                m.format === "ZOOM"
                                  ? "bg-[#e8f0fe] text-[#0b57d0]"
                                  : "bg-[#f0f4f9] text-[#1f1f1f]"
                              }`}
                            >
                              {m.format === "ZOOM" ? "Zoom" : t.common.inPerson}
                            </span>
                            <span className="rounded-full bg-[#f0f4f9] px-2.5 py-0.5 text-[11px] font-medium text-[#444746]">
                              {m.accessType === "OPEN" ? t.common.openMeeting : t.common.closedMeeting}
                            </span>
                          </div>
                        </td>

                        <td className="py-4 align-top text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <JoinZoomButton
                              meetingTitle={title}
                              format={m.format}
                              zoomUrl={m.zoomUrl}
                              zoomMeetingId={m.zoomMeetingId}
                              zoomPasscode={m.zoomPasscode}
                              entryNotes={
                                locale === "id" ? m.entryNotesId || m.entryNotes : m.entryNotes
                              }
                              contactPhones={phones}
                              fallbackZoom={fallbackZoom}
                              isPaused={m.isPaused}
                              locale={locale}
                              compact
                            />
                            {m.lat != null && m.lng != null && (
                              <a
                                href={`https://maps.google.com/?q=${m.lat},${m.lng}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#0b57d0] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#0842a0]"
                              >
                                <MapPin strokeWidth={1.75} className="h-3.5 w-3.5" />
                                <span>{locale === "id" ? "Peta" : "Directions"}</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedMeeting(m)}
                              data-testid="meeting-details-btn"
                              className="inline-flex min-h-[32px] items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#1f1f1f] transition hover:bg-[#f0f4f9]"
                            >
                              {locale === "id" ? "Detail" : "Details"}
                            </button>
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Share on WhatsApp"
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50/75 px-2.5 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
                            >
                              <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="sr-only">Share</span>
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Minimalist List (< md) */}
            <div className="mt-2 divide-y divide-slate-100 md:hidden">
              {filtered.map((m) => {
                const waUrl = buildWhatsAppShareUrl(formatMeetingWhatsAppText(m));
                const phones = extractPhonesFromText(m.contactNote);
                const title = locale === "id" ? m.titleId : m.title;

                return (
                  <article key={m.id} className="min-w-0 py-4 first:pt-2 last:pb-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-[#0b57d0]">
                        {formatDay(m.dayOfWeek, locale)} • {m.time24} ({formatTime12h(m.time24)})
                      </span>
                      <div className="flex items-center gap-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            m.format === "ZOOM"
                              ? "bg-[#e8f0fe] text-[#0b57d0]"
                              : "bg-[#f0f4f9] text-[#1f1f1f]"
                          }`}
                        >
                          {m.format === "ZOOM" ? "Zoom" : t.common.inPerson}
                        </span>
                        <span className="rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[11px] text-[#444746]">
                          {formatCityLabel(m.city)}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-1.5 break-words text-base font-semibold text-[#1f1f1f]">
                      {title}
                    </h3>

                    <p className="mt-0.5 break-words text-xs text-[#444746]">
                      {m.venueName || (m.format === "ZOOM" ? t.common.zoomMeeting : "")}
                      {m.venueName && m.address ? ` — ${m.address}` : ""}
                    </p>

                    {m.isPaused && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700">
                        <AlertCircle strokeWidth={1.75} className="h-3 w-3" />
                        <span>{t.common.paused}</span>
                      </div>
                    )}

                    {m.videoUrl && (
                      <video
                        src={m.videoUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="mt-2 max-h-48 w-full rounded-xl bg-black"
                      />
                    )}
                    {!m.videoUrl && m.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setSelectedMeeting(m)}
                        className="mt-2 block overflow-hidden rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0b57d0]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.imageUrl}
                          alt={title}
                          className="h-28 w-44 object-cover"
                        />
                      </button>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <JoinZoomButton
                        meetingTitle={title}
                        format={m.format}
                        zoomUrl={m.zoomUrl}
                        zoomMeetingId={m.zoomMeetingId}
                        zoomPasscode={m.zoomPasscode}
                        entryNotes={locale === "id" ? m.entryNotesId || m.entryNotes : m.entryNotes}
                        contactPhones={phones}
                        fallbackZoom={fallbackZoom}
                        isPaused={m.isPaused}
                        locale={locale}
                        compact
                      />
                      {m.lat != null && m.lng != null && (
                        <a
                          href={`https://maps.google.com/?q=${m.lat},${m.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#0b57d0] px-3 py-1 text-xs font-semibold text-white"
                        >
                          <MapPin strokeWidth={1.75} className="h-3.5 w-3.5" />
                          <span>{locale === "id" ? "Peta" : "Directions"}</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedMeeting(m)}
                        className="inline-flex min-h-[34px] items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#1f1f1f]"
                      >
                        {locale === "id" ? "Detail" : "Details"}
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/75 px-3 py-1 text-xs font-medium text-emerald-800"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Share</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Where We Meet: KOI Kemang Venue Showcase (AA Bali inspired) */}
      {showKoiShowcase && (
        <section
          aria-labelledby="where-we-meet-heading"
          className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white"
        >
          <div className="grid gap-0 lg:grid-cols-12">
            <VenuePhotoGallery
              photos={
                koiVenuePhotos && koiVenuePhotos.length > 0
                  ? koiVenuePhotos
                  : [
                      {
                        id: "koi-default-1",
                        venueSlug: "koi-kemang",
                        url: "/venues/koi-kemang-1.webp",
                        caption: "KOI Kemang in South Jakarta — Saturday A.A. meeting venue",
                        isCover: true,
                        sortOrder: 0,
                      },
                      {
                        id: "koi-default-2",
                        venueSlug: "koi-kemang",
                        url: "/venues/koi-kemang-2.webp",
                        caption: "Inside KOI Kemang dining and upstairs meeting access in South Jakarta",
                        isCover: false,
                        sortOrder: 1,
                      },
                    ]
              }
              locale={locale}
            />

            <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0b57d0]">
                  <MapPin strokeWidth={1.75} className="h-3.5 w-3.5" />
                  <span>{locale === "id" ? "Tempat Pertemuan Kami" : "Where We Meet"}</span>
                </span>
                <h2 id="where-we-meet-heading" className="text-2xl font-semibold text-[#1f1f1f]">
                  KOI Kemang — South Jakarta
                </h2>
                <p className="text-sm font-medium text-[#0b57d0]">
                  {locale === "id"
                    ? "Setiap Sabtu • 10:00 WIB (10:00 AM) • Pertemuan Terbuka Tatap Muka"
                    : "Saturdays • 10:00 AM WIB • Open In-Person Meeting"}
                </p>
                <p className="text-sm leading-relaxed text-[#444746]">
                  {locale === "id"
                    ? "Pertemuan tatap muka akhir pekan Jakarta kami bertemu di lantai 2 KOI Kemang. Masuk melalui tangga belakang dekat kamar kecil."
                    : "Our Saturday morning Jakarta fellowship meets on the 2nd floor of KOI Kemang. Enter through the back stairwell near the restrooms — newcomers and visitors are always warmly welcome."}
                </p>
                <p className="text-xs font-medium text-[#1f1f1f]">
                  Jl. Kemang Raya No.72b, Kemang, South Jakarta 12730
                </p>
                <p className="rounded-2xl bg-[#f0f4f9] p-3.5 text-xs leading-relaxed text-[#444746]">
                  {locale === "id"
                    ? "Sesuai Tradisi Ketujuh A.A., grup lokal membiayai dirinya sendiri dan membayar sewa ruang pertemuan. A.A. tidak berafiliasi dengan maupun mempromosikan KOI Kemang."
                    : "In keeping with A.A.’s Seventh Tradition, local groups are self-supporting and pay rent for their meeting space. A.A. is not affiliated with or endorsing KOI Kemang."}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5 pt-2">
                <a
                  href="https://maps.google.com/?q=-6.2654,106.8147"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0]"
                >
                  <MapPin strokeWidth={1.75} className="h-3.5 w-3.5" />
                  <span>{t.common.openInGoogleMaps}</span>
                  <ArrowUpRight strokeWidth={1.75} className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setCity("jakarta");
                    setDay("6");
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#1f1f1f] hover:bg-[#f0f4f9]"
                >
                  <Calendar strokeWidth={1.75} className="h-3.5 w-3.5" />
                  <span>
                    {locale === "id" ? "Lihat Pertemuan Sabtu Kemang" : "View Saturday Kemang Meeting"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Map */}
      <MeetingMap markers={mapMarkers} locale={locale} />

      {/* Meeting Details Modal (AA Bali detail page inspired) */}
      {selectedMeeting && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={locale === "id" ? selectedMeeting.titleId : selectedMeeting.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMeeting(null);
          }}
        >
          <div className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-lg sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-[11px] font-semibold text-[#0b57d0]">
                    {formatCityLabel(selectedMeeting.city)} •{" "}
                    {selectedMeeting.format === "ZOOM" ? "Zoom" : t.common.inPerson}
                  </span>
                  {selectedMeeting.isVerified && (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {locale === "id" ? "Terverifikasi" : "Verified"}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 break-words text-lg font-semibold text-[#1f1f1f]">
                  {locale === "id" ? selectedMeeting.titleId : selectedMeeting.title}
                </h3>
                <p className="mt-0.5 text-sm font-medium text-[#0b57d0]">
                  {formatDay(selectedMeeting.dayOfWeek, locale)} • {selectedMeeting.time24} (
                  {formatTime12h(selectedMeeting.time24)}){" "}
                  {formatTimezoneLabel(selectedMeeting.timezone)}
                </p>
                {selectedMeeting.lastConfirmedAt && (
                  <p className="mt-0.5 text-[11px] text-[#444746]">
                    {locale === "id" ? "Dikonfirmasi:" : "Confirmed:"}{" "}
                    {new Date(selectedMeeting.lastConfirmedAt).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" })}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedMeeting(null)}
                aria-label="Close meeting details"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f0f4f9] text-[#444746] hover:bg-slate-200"
              >
                <X strokeWidth={1.75} className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#444746]">
              {selectedMeeting.isPaused && (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 font-medium text-red-700">
                  <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0" />
                  <span>
                    {t.common.paused}
                    {selectedMeeting.pauseReason ? `: ${selectedMeeting.pauseReason}` : ""}
                  </span>
                </div>
              )}

              <MediaRenderer
                imageUrl={selectedMeeting.imageUrl}
                videoUrl={selectedMeeting.videoUrl}
                youtubeUrl={selectedMeeting.youtubeUrl}
                alt={locale === "id" ? selectedMeeting.titleId : selectedMeeting.title}
              />

              {(selectedMeeting.venueName || selectedMeeting.address) && (
                <div className="rounded-2xl bg-[#f0f4f9] p-3.5">
                  <p className="font-semibold text-[#1f1f1f]">{selectedMeeting.venueName}</p>
                  {selectedMeeting.address && <p className="mt-0.5">{selectedMeeting.address}</p>}
                </div>
              )}

              {(selectedMeeting.entryNotes || selectedMeeting.entryNotesId) && (
                <p className="leading-relaxed">
                  {locale === "id"
                    ? selectedMeeting.entryNotesId || selectedMeeting.entryNotes
                    : selectedMeeting.entryNotes}
                </p>
              )}

              {selectedMeeting.contactNote && (
                <div className="space-y-1.5 rounded-2xl border border-slate-200/80 p-3.5">
                  <p>{selectedMeeting.contactNote}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {extractPhonesFromText(selectedMeeting.contactNote).map((ph) => (
                      <a
                        key={ph}
                        href={buildWhatsAppDirectUrl(ph)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{ph.trim()}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <JoinZoomButton
                  meetingTitle={locale === "id" ? selectedMeeting.titleId : selectedMeeting.title}
                  format={selectedMeeting.format}
                  zoomUrl={selectedMeeting.zoomUrl}
                  zoomMeetingId={selectedMeeting.zoomMeetingId}
                  zoomPasscode={selectedMeeting.zoomPasscode}
                  entryNotes={
                    locale === "id"
                      ? selectedMeeting.entryNotesId || selectedMeeting.entryNotes
                      : selectedMeeting.entryNotes
                  }
                  contactPhones={extractPhonesFromText(selectedMeeting.contactNote)}
                  fallbackZoom={fallbackZoom}
                  isPaused={selectedMeeting.isPaused}
                  locale={locale}
                />
                {selectedMeeting.lat != null && selectedMeeting.lng != null && (
                  <a
                    href={`https://maps.google.com/?q=${selectedMeeting.lat},${selectedMeeting.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#1f1f1f] hover:bg-[#f0f4f9]"
                  >
                    <MapPin strokeWidth={1.75} className="h-3.5 w-3.5" />
                    <span>{t.common.openInGoogleMaps}</span>
                    <ArrowUpRight strokeWidth={1.75} className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={buildWhatsAppShareUrl(formatMeetingWhatsAppText(selectedMeeting))}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 sm:ml-auto"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Share</span>
                </a>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <ReportListingButton targetType="MEETING" targetId={selectedMeeting.id} locale={locale} />
                {canManage && (
                  <Link
                    href="/dashboard/meetings"
                    className="rounded-full bg-[#1f1f1f] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {locale === "id" ? "Ubah Jadwal (Admin)" : "Edit Schedule (Admin)"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
