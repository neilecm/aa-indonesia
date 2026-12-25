"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DAYS_EN } from "@/lib/i18n";
import { buildWhatsAppShareUrl, formatMeetingWhatsAppText } from "@/lib/whatsapp";
import { normalizeZoomJoinUrl } from "@/lib/zoom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { JoinZoomButton } from "./JoinZoomButton";
import { LanguageSelector } from "./LanguageSelector";
import { useLanguage } from "./LanguageProvider";
import { MapPinPicker } from "./MapPinPicker";
import { VenuePhotoManager } from "./VenuePhotoManager";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "./MediaAttachmentFields";

const CITY_LABELS: Record<string, string> = {
  jakarta: "Jakarta",
  tangerang: "Tangerang",
  surabaya: "Surabaya",
  "jakarta-alanon": "Jakarta Al-Anon",
  "bali-alanon": "Bali Al-Anon",
};

function formatCityLabel(slug: string): string {
  return CITY_LABELS[slug] ?? slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

const labelCls = "mb-1 block text-[11px] font-semibold text-[#444746]";

export interface ManagedMeeting {
  id: string;
  title: string;
  titleId: string;
  city: string;
  dayOfWeek: number;
  time24: string;
  timezone: string;
  format: "ZOOM" | "IN_PERSON" | "HYBRID";
  accessType: "OPEN" | "CLOSED";
  venueName: string | null;
  address: string | null;
  entryNotes: string | null;
  lat: number | null;
  lng: number | null;
  zoomUrl: string | null;
  zoomMeetingId: string | null;
  zoomPasscode: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  isPaused: boolean;
  pauseReason: string | null;
}

export interface ManagedContact {
  id: string;
  region: string;
  audience: string;
  firstName: string;
  locationName?: string | null;
  lat?: number | null;
  lng?: number | null;
  phone: string | null;
  email: string | null;
  languages: string;
  countryCode: string | null;
  notes: string | null;
  isVerified: boolean;
}

export interface ManagedRegion {
  id: string;
  slug: string;
  name: string;
}

export function MeetingManagerClient({
  meetings,
  contacts = [],
  regions = [],
  auditLogs,
  suggestions,
  zoomApiConfigured,
  teamsApiConfigured = false,
}: {
  meetings: ManagedMeeting[];
  contacts?: ManagedContact[];
  regions?: ManagedRegion[];
  auditLogs: {
    id: string;
    meetingId: string;
    action: string;
    createdAt: string;
    meetingTitle: string;
    changedByName: string;
  }[];
  suggestions: {
    id: string;
    note: string;
    proposedDataJson: string;
    status: string;
    submittedByName: string;
    meetingTitle: string | null;
  }[];
  zoomApiConfigured: boolean;
  teamsApiConfigured?: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"meetings" | "contacts" | "hometowns" | "venuePhotos">(
    "meetings"
  );
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [titleId, setTitleId] = useState("");
  const [city, setCity] = useState("jakarta");
  const [dayOfWeek, setDayOfWeek] = useState(6);
  const [time24, setTime24] = useState("10:00");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [format, setFormat] = useState<"ZOOM" | "IN_PERSON" | "HYBRID">("IN_PERSON");
  const [accessType, setAccessType] = useState<"OPEN" | "CLOSED">("OPEN");
  const [venueName, setVenueName] = useState("");
  const [address, setAddress] = useState("");
  const [entryNotes, setEntryNotes] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [zoomUrl, setZoomUrl] = useState("");
  const [zoomMeetingId, setZoomMeetingId] = useState("");
  const [zoomPasscode, setZoomPasscode] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [existingVideoUrl, setExistingVideoUrl] = useState<string | null>(null);
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [waPreview, setWaPreview] = useState<{ text: string; url: string } | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  function loadForEdit(m: ManagedMeeting) {
    setActiveTab("meetings");
    setShowMeetingForm(true);
    setEditingId(m.id);
    setTitle(m.title);
    setTitleId(m.titleId);
    setCity(m.city);
    setDayOfWeek(m.dayOfWeek);
    setTime24(m.time24);
    setTimezone(m.timezone);
    setFormat(m.format);
    setAccessType(m.accessType);
    setVenueName(m.venueName || "");
    setAddress(m.address || "");
    setEntryNotes(m.entryNotes || "");
    setLat(m.lat != null ? String(m.lat) : "");
    setLng(m.lng != null ? String(m.lng) : "");
    setZoomUrl(m.zoomUrl || "");
    setZoomMeetingId(m.zoomMeetingId || "");
    setZoomPasscode(m.zoomPasscode || "");
    setExistingImageUrl(m.imageUrl ?? null);
    setExistingVideoUrl(m.videoUrl ?? null);
    setMediaUrl(m.youtubeUrl || (!m.imageUrl && !m.videoUrl ? "" : ""));
    setMediaFile(null);
    setUploadedMedia(null);
    setIsPaused(m.isPaused);
    setPauseReason(m.pauseReason || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setTitleId("");
    setVenueName("");
    setAddress("");
    setEntryNotes("");
    setLat("");
    setLng("");
    setZoomUrl("");
    setZoomMeetingId("");
    setZoomPasscode("");
    setMediaFile(null);
    setMediaUrl("");
    setExistingImageUrl(null);
    setExistingVideoUrl(null);
    setUploadedMedia(null);
    setIsPaused(false);
    setPauseReason("");
  }

  async function saveMeeting(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia) return;
    setStatusMsg("");

    let imageUrl = existingImageUrl;
    let videoUrl = existingVideoUrl;

    if (uploadedMedia) {
      if (uploadedMedia.kind === "video") {
        videoUrl = uploadedMedia.url;
        imageUrl = null;
      } else {
        imageUrl = uploadedMedia.url;
        videoUrl = null;
      }
    } else if (mediaUrl.trim()) {
      imageUrl = null;
      videoUrl = null;
    }

    const payload = {
      title,
      titleId: titleId || title,
      city,
      dayOfWeek: Number(dayOfWeek),
      time24,
      timezone,
      format,
      accessType,
      venueName: venueName || null,
      address: address || null,
      entryNotes: entryNotes || null,
      lat: lat ? Number(lat) : null,
      lng: lng ? Number(lng) : null,
      zoomUrl: zoomUrl || null,
      zoomMeetingId: zoomMeetingId || null,
      zoomPasscode: zoomPasscode || null,
      imageUrl: imageUrl || undefined,
      videoUrl: videoUrl || undefined,
      youtubeUrl: mediaUrl.trim() || undefined,
      isPaused,
      pauseReason: pauseReason || null,
    };

    const url = editingId ? `/api/meetings/${editingId}` : "/api/meetings";
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      error?: string;
      whatsappText?: string;
      whatsappShareUrl?: string;
    };
    if (!res.ok) {
      setStatusMsg(data.error || "Failed to save meeting.");
      return;
    }

    if (data.whatsappText && data.whatsappShareUrl) {
      setWaPreview({ text: data.whatsappText, url: data.whatsappShareUrl });
    }
    setStatusMsg(editingId ? "Meeting updated & logged!" : "Meeting created & logged!");
    resetForm();
    router.refresh();
  }

  async function generateZoom() {
    setStatusMsg("");
    const res = await fetch("/api/meetings/zoom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: title || "A.A. Indonesia Meeting", timezone }),
    });
    const data = (await res.json()) as {
      error?: string;
      joinUrl?: string;
      meetingId?: string;
      passcode?: string;
    };
    if (!res.ok) {
      setStatusMsg(data.error || "Zoom API unavailable.");
      return;
    }
    setZoomUrl(data.joinUrl || "");
    setZoomMeetingId(data.meetingId || "");
    setZoomPasscode(data.passcode || "");
    setStatusMsg("Zoom link created via Zoom API!");
  }

  async function generateTeams() {
    setStatusMsg("");
    const res = await fetch("/api/meetings/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: title || "A.A. Indonesia Meeting" }),
    });
    const data = (await res.json()) as {
      error?: string;
      joinUrl?: string;
      meetingId?: string;
    };
    if (!res.ok) {
      setStatusMsg(data.error || "Microsoft Teams API unavailable.");
      return;
    }
    setZoomUrl(data.joinUrl || "");
    setZoomMeetingId("");
    setZoomPasscode("");
    setStatusMsg("Microsoft Teams link created via Graph API!");
  }

  async function rollback(meetingId: string, auditLogId: string) {
    const res = await fetch(`/api/meetings/${meetingId}/rollback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auditLogId }),
    });
    if (res.ok) {
      setStatusMsg("Rolled back meeting to previous state.");
      router.refresh();
    }
  }

  async function decideSuggestion(id: string, decision: "APPROVED" | "REJECTED") {
    await fetch(`/api/meetings/suggestions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    router.refresh();
  }

  const { t } = useLanguage();

  return (
    <div className="space-y-5">
      {/* 3 Clean Horizontal Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {(
          [
            ["meetings", `${t.meetingsDash.tabMeetings} (${meetings.length})`],
            ["contacts", `${t.meetingsDash.tabContacts} (${contacts.length})`],
            ["hometowns", t.meetingsDash.tabHometowns],
            ["venuePhotos", t.meetingsDash.tabVenuePhotos],
          ] as const
        ).map(([tabKey, tabLabel]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === tabKey
                ? "bg-[#0b57d0] text-white"
                : "border border-slate-200 bg-white text-[#444746] hover:border-[#0b57d0] hover:text-[#1f1f1f]"
            }`}
          >
            {tabLabel}
          </button>
        ))}
      </div>

      {activeTab === "meetings" && (
        <div className="space-y-5">
          {/* Collapsible + Add New Meeting Trigger & Form */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                if (showMeetingForm && editingId) resetForm();
                setShowMeetingForm((v) => !v);
              }}
              className="inline-flex w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0]"
            >
              <span>{showMeetingForm ? (editingId ? "Editing Meeting" : "Hide Meeting Form") : "+ Add New Meeting"}</span>
              {showMeetingForm ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {statusMsg && <span className="text-xs font-semibold text-emerald-700">{statusMsg}</span>}
          </div>

          {showMeetingForm && (
            <form
              onSubmit={saveMeeting}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1f1f1f]">
                  {editingId ? "Edit Meeting" : "Add New Meeting"}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setShowMeetingForm(false);
                    }}
                    className="inline-flex w-fit items-center rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-[#444746] hover:bg-slate-50"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Title (English) *</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Jakarta Kemang Big Book Study"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className={labelCls}>Title (Bahasa Indonesia)</label>
                  <input
                    value={titleId}
                    onChange={(e) => setTitleId(e.target.value)}
                    placeholder="e.g. Pertemuan Big Book Kemang"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className={labelCls}>City / Area *</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="jakarta">Jakarta</option>
                    <option value="tangerang">Tangerang</option>
                    <option value="surabaya">Surabaya</option>
                    <option value="jakarta-alanon">Jakarta Al-Anon</option>
                    <option value="bali-alanon">Bali Al-Anon</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Day *</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {DAYS_EN.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Time *</label>
                  <input
                    type="time"
                    required
                    value={time24}
                    onChange={(e) => setTime24(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className={labelCls}>Format *</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as "ZOOM" | "IN_PERSON" | "HYBRID")}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="ZOOM">ZOOM</option>
                    <option value="IN_PERSON">IN PERSON</option>
                    <option value="HYBRID">HYBRID</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Access *</label>
                  <select
                    value={accessType}
                    onChange={(e) => setAccessType(e.target.value as "OPEN" | "CLOSED")}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Venue Name</label>
                  <input
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder="e.g. Koi Café Kemang"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className={labelCls}>Full Address</label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Jl. Kemang Raya No. 72"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <MapPinPicker
                    lat={lat}
                    lng={lng}
                    onChange={(nextLat, nextLng) => {
                      setLat(nextLat);
                      setLng(nextLng);
                    }}
                    defaultSearch={[venueName, address, city].filter(Boolean).join(", ")}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Entry Notes</label>
                <input
                  value={entryNotes}
                  onChange={(e) => setEntryNotes(e.target.value)}
                  placeholder="e.g. 2nd floor back stairwell"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className={labelCls}>Zoom Join URL</label>
                  <input
                    value={zoomUrl}
                    onChange={(e) => setZoomUrl(e.target.value)}
                    placeholder="e.g. https://us02web.zoom.us/j/..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className={labelCls}>Zoom Meeting ID</label>
                  <div className="flex min-w-0 gap-2">
                    <input
                      value={zoomMeetingId}
                      onChange={(e) => setZoomMeetingId(e.target.value)}
                      placeholder="e.g. 584 915 6641"
                      className="min-w-0 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    {zoomMeetingId.replace(/\D/g, "").length >= 9 && !zoomUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          const built = normalizeZoomJoinUrl(null, zoomMeetingId);
                          if (built) setZoomUrl(built);
                        }}
                        className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-[#e8f0fe] px-2.5 py-2 text-xs font-semibold text-[#0b57d0]"
                      >
                        Build URL
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Zoom Passcode</label>
                  <div className="flex min-w-0 flex-wrap gap-2">
                    <input
                      value={zoomPasscode}
                      onChange={(e) => setZoomPasscode(e.target.value)}
                      placeholder="Optional passcode"
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    {zoomApiConfigured && (
                      <button
                        type="button"
                        onClick={generateZoom}
                        className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Auto Zoom
                      </button>
                    )}
                    {teamsApiConfigured && (
                      <button
                        type="button"
                        onClick={generateTeams}
                        className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-3 py-2 text-xs font-semibold text-white"
                      >
                        Auto Teams
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Meeting Flyer / Venue Media</label>
                <MediaAttachmentFields
                  file={mediaFile}
                  onFileChange={setMediaFile}
                  url={mediaUrl}
                  onUrlChange={setMediaUrl}
                  uploadLabel="Meeting Flyer Image / Venue Video"
                  uploadedMedia={uploadedMedia}
                  onUploadedChange={setUploadedMedia}
                  onUploadingChange={setIsUploadingMedia}
                  testIdPrefix="meeting-media"
                />
                {!uploadedMedia && (existingVideoUrl || existingImageUrl) && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {existingVideoUrl ? (
                        <video
                          src={existingVideoUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="h-14 w-24 shrink-0 rounded-lg bg-black"
                        />
                      ) : existingImageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={existingImageUrl}
                          alt="Attached meeting media"
                          className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1f1f1f]">
                          {existingVideoUrl ? "Attached video" : "Attached image"}
                        </p>
                        <p className="truncate text-[11px] text-[#444746]">
                          {(existingVideoUrl || existingImageUrl || "").split("/").pop()}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExistingImageUrl(null);
                        setExistingVideoUrl(null);
                      }}
                      className="inline-flex w-fit shrink-0 items-center rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-red-700">
                  <input
                    type="checkbox"
                    checked={isPaused}
                    onChange={(e) => setIsPaused(e.target.checked)}
                  />
                  Temporarily Pause Meeting
                </label>
                {isPaused && (
                  <input
                    value={pauseReason}
                    onChange={(e) => setPauseReason(e.target.value)}
                    placeholder="Pause reason (e.g. Holiday closure)"
                    className="min-w-[200px] flex-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={isUploadingMedia}
                className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
              >
                {isUploadingMedia
                  ? t.media.uploadingMedia
                  : editingId
                    ? "Save Changes & Generate WhatsApp Post"
                    : "Create Meeting"}
              </button>
            </form>
          )}

          {waPreview && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <h3 className="text-sm font-bold text-emerald-900">
                Ready-to-Post WhatsApp Group Announcement
              </h3>
              <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white p-3 text-xs text-slate-800">
                {waPreview.text}
              </pre>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={waPreview.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Open in WhatsApp →
                </a>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(waPreview.text)}
                  className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800"
                >
                  Copy Text
                </button>
              </div>
            </div>
          )}

          {/* All Active Meetings FIRST */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="text-base font-bold text-[#1f1f1f]">All Active Meetings</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {meetings.map((m) => {
                const waUrl = buildWhatsAppShareUrl(formatMeetingWhatsAppText(m));
                return (
                  <div key={m.id} className="flex flex-col gap-2.5 py-3 text-xs md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0">
                      <strong className="break-words text-sm text-[#1f1f1f]">{m.title}</strong>
                      <div className="text-[#444746]">
                        {formatCityLabel(m.city)} • {DAYS_EN[m.dayOfWeek]} {m.time24} • {m.format.replace("_", " ")}
                        {m.isPaused ? " • PAUSED" : ""}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <JoinZoomButton
                        meetingTitle={m.title}
                        format={m.format}
                        zoomUrl={m.zoomUrl}
                        zoomMeetingId={m.zoomMeetingId}
                        zoomPasscode={m.zoomPasscode}
                        entryNotes={m.entryNotes}
                        isPaused={m.isPaused}
                        compact
                      />
                      <button
                        type="button"
                        onClick={() => loadForEdit(m)}
                        className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#1f1f1f] hover:border-[#0b57d0] hover:text-[#0b57d0]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/meetings/${m.id}`, { method: "DELETE" });
                          if (res.ok) {
                            setStatusMsg(`Deleted meeting "${m.title}".`);
                            router.refresh();
                          }
                        }}
                        data-testid={`admin-delete-meeting-${m.id}`}
                        className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        WhatsApp Share
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {activeTab === "venuePhotos" && (
        <VenuePhotoManager
          meetings={meetings}
          onRefresh={() => router.refresh()}
        />
      )}

      {activeTab === "contacts" && (
        <AdminContactsManager contacts={contacts} onRefresh={() => router.refresh()} />
      )}

      {activeTab === "hometowns" && (
        <div className="space-y-5">
          <AdminRegionsManager regions={regions} onRefresh={() => router.refresh()} />

          {suggestions.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-[#1f1f1f]">Member Suggestions Queue</h2>
              <div className="mt-3 space-y-3">
                {suggestions.map((s) => (
                  <div key={s.id} className="rounded-lg border border-slate-200 bg-[#f8f9fa] p-3 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>
                        {s.submittedByName} — {s.meetingTitle || "New Meeting"}
                      </span>
                      <span>{s.status}</span>
                    </div>
                    <p className="mt-1 text-[#444746]">{s.note}</p>
                    {s.status === "PENDING" && (
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => decideSuggestion(s.id, "APPROVED")}
                          className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-3 py-1 font-semibold text-white"
                        >
                          Approve &amp; Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => decideSuggestion(s.id, "REJECTED")}
                          className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold text-[#444746]"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Collapsible Recent Audit Log (1-Click Rollback) */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <button
              type="button"
              onClick={() => setShowAuditLog((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <h2 className="text-base font-bold text-[#1f1f1f]">
                Recent Audit Log (1-Click Rollback) ({auditLogs.length})
              </h2>
              {showAuditLog ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
            </button>
            {showAuditLog && (
              <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
                {auditLogs.length === 0 ? (
                  <p className="text-[#444746]">No schedule edits recorded yet.</p>
                ) : (
                  auditLogs.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f8f9fa] p-2.5">
                      <div>
                        <strong>{log.action}</strong> on <strong>{log.meetingTitle}</strong> by{" "}
                        {log.changedByName} ({new Date(log.createdAt).toLocaleString()})
                      </div>
                      {log.action !== "CREATE" && (
                        <button
                          type="button"
                          onClick={() => rollback(log.meetingId, log.id)}
                          className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-amber-100 px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-200"
                        >
                          Rollback
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function AdminContactsManager({
  contacts,
  onRefresh,
}: {
  contacts: ManagedContact[];
  onRefresh: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("");
  const [region, setRegion] = useState("jakarta");
  const [audience, setAudience] = useState("GENERAL");
  const [locationName, setLocationName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [languages, setLanguages] = useState("English");
  const [countryCode, setCountryCode] = useState("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState("");

  function loadContact(c: ManagedContact) {
    setShowForm(true);
    setEditingId(c.id);
    setFirstName(c.firstName);
    setRegion(c.region);
    setAudience(c.audience);
    setLocationName(c.locationName || "");
    setLat(c.lat != null ? String(c.lat) : "");
    setLng(c.lng != null ? String(c.lng) : "");
    setPhone(c.phone || "");
    setEmail(c.email || "");
    setLanguages(c.languages);
    setCountryCode(c.countryCode || "");
    setNotes(c.notes || "");
  }

  async function saveContact(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const url = editingId ? `/api/contacts/${editingId}` : "/api/contacts";
    const method = editingId ? "PATCH" : "POST";
    const parsedLat = lat.trim() !== "" && !Number.isNaN(Number(lat)) ? Number(lat) : null;
    const parsedLng = lng.trim() !== "" && !Number.isNaN(Number(lng)) ? Number(lng) : null;
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName,
        region,
        audience,
        locationName: locationName || null,
        lat: parsedLat,
        lng: parsedLng,
        phone,
        email,
        languages,
        countryCode: countryCode || null,
        notes,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) return setMsg(d.error || "Failed to save contact.");
    setMsg(editingId ? "Contact updated." : "Contact created.");
    setEditingId(null);
    setFirstName("");
    setLocationName("");
    setLat("");
    setLng("");
    setPhone("");
    setEmail("");
    setNotes("");
    onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
        >
          <span>{showForm ? (editingId ? "Editing Contact" : "Hide Contact Form") : "+ Add Contact"}</span>
          {showForm ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {msg && <p className="text-xs font-semibold text-[#0b57d0]">{msg}</p>}
      </div>

      {showForm && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1f1f1f]">
              {editingId ? "Edit Contact" : "Add Contact"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setFirstName("");
                  setLocationName("");
                  setLat("");
                  setLng("");
                  setPhone("");
                  setEmail("");
                  setNotes("");
                  setShowForm(false);
                }}
                className="inline-flex w-fit items-center rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-[#444746] hover:bg-slate-50"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={saveContact} className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label className={labelCls}>First name / alias *</label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Alex"
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className={labelCls}>Region / City *</label>
              <input
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g. jakarta, surabaya, loners"
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className={labelCls}>Audience</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="GENERAL">Everyone</option>
                <option value="MEN">Men</option>
                <option value="WOMEN">Women</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>WhatsApp Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +62 812..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. contact@example.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className={labelCls}>Country Code</label>
              <input
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                placeholder="e.g. ID, US, AU"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <label className={labelCls}>Languages Spoken</label>
              <LanguageSelector value={languages} onChange={setLanguages} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Notes</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional availability or notes"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className={labelCls}>City / Area</label>
              <input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. Sumbawa, Kemang"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <MapPinPicker
                lat={lat}
                lng={lng}
                onChange={(nextLat, nextLng) => {
                  setLat(nextLat);
                  setLng(nextLng);
                }}
                defaultSearch={locationName}
                label="Contact Google Maps Pin (optional)"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0] sm:col-span-3 sm:justify-self-start"
            >
              {editingId ? "Save Contact Changes" : "Add Contact"}
            </button>
          </form>
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-bold text-[#1f1f1f]">
          All Contacts (Helpline, Loners &amp; Al-Anon)
        </h2>
        <div className="mt-3 divide-y divide-slate-100">
          {contacts.map((c) => (
            <div
              key={c.id}
              data-testid={`managed-contact-${c.firstName}`}
              className="flex flex-col gap-2 py-2.5 text-xs md:flex-row md:items-center md:justify-between"
            >
              <div>
                <strong className="text-[#1f1f1f]">{c.firstName}</strong>{" "}
                <span className="text-[#444746]">
                  ({formatCityLabel(c.region)} • {c.audience}) {c.phone || ""} {c.email ? `• ${c.email}` : ""}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => loadContact(c)}
                  className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#1f1f1f] hover:border-[#0b57d0] hover:text-[#0b57d0]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/contacts/${c.id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ isVerified: !c.isVerified }),
                    });
                    onRefresh();
                  }}
                  className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700"
                >
                  {c.isVerified ? "Unverify" : "Verify"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/contacts/${c.id}`, { method: "DELETE" });
                    onRefresh();
                  }}
                  className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function AdminRegionsManager({
  regions,
  onRefresh,
}: {
  regions: ManagedRegion[];
  onRefresh: () => void;
}) {
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  async function saveRegion(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingId) {
      await fetch(`/api/regions/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
    } else {
      await fetch("/api/regions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
    }
    setName("");
    setEditingId(null);
    onRefresh();
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-base font-bold text-[#1f1f1f]">Member Hometowns / Regions</h2>
      <form onSubmit={saveRegion} className="mt-3 flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1">
          <label className={labelCls}>Hometown Name *</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bandung"
            required
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
        >
          {editingId ? "Save Hometown" : "Add Hometown"}
        </button>
        {editingId && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setName("");
            }}
            className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#444746]"
          >
            Cancel
          </button>
        )}
      </form>
      <div className="mt-3 divide-y divide-slate-100">
        {regions.length === 0 ? (
          <p className="text-xs text-[#444746]">No custom hometowns added yet.</p>
        ) : (
          regions.map((r) => (
            <div
              key={r.id}
              data-testid={`managed-region-${r.name}`}
              className="flex items-center justify-between gap-2 py-2 text-xs"
            >
              <span>
                <strong>{r.name}</strong> ({r.slug})
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(r.id);
                    setName(r.name);
                  }}
                  className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#1f1f1f] hover:border-[#0b57d0]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/regions/${r.id}`, { method: "DELETE" });
                    onRefresh();
                  }}
                  className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
