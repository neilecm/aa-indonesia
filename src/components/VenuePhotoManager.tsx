"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, ImagePlus, Star, Trash2 } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import type { VenuePhotoItem } from "@/lib/venue-photos";
import { formatDay } from "@/lib/i18n";

export interface MeetingMediaEntry {
  id: string;
  title: string;
  city: string;
  format: string;
  dayOfWeek: number;
  time24: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
}

function formatMeetingFormatLabel(format: string): string {
  if (format === "IN_PERSON") return "IN PERSON";
  return format;
}

export function VenuePhotoManager({
  meetings = [],
  onRefresh,
}: {
  meetings?: MeetingMediaEntry[];
  onRefresh?: () => void;
}) {
  const { locale, t } = useLanguage();
  const [filter, setFilter] = useState<string>("all");
  const [photos, setPhotos] = useState<VenuePhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [savedCaptionId, setSavedCaptionId] = useState<string | null>(null);

  const [meetingList, setMeetingList] = useState<MeetingMediaEntry[]>(() =>
    meetings.filter((m) => Boolean(m.imageUrl || m.videoUrl))
  );
  const [meetingError, setMeetingError] = useState("");
  const [busyMeetingKey, setBusyMeetingKey] = useState<string | null>(null);

  useEffect(() => {
    setMeetingList(meetings.filter((m) => Boolean(m.imageUrl || m.videoUrl)));
  }, [meetings]);

  const loadPhotos = useCallback(async () => {
    try {
      const res = await fetch("/api/venue-photos?venue=koi-kemang", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMsg(errData.error || `Failed to load venue photos (${res.status}).`);
        return;
      }
      const data = (await res.json()) as { photos?: VenuePhotoItem[] };
      const list = data.photos ?? [];
      setPhotos(list);
      const map: Record<string, string> = {};
      for (const p of list) {
        map[p.id] = p.caption ?? "";
      }
      setCaptions(map);
    } catch {
      setStatusMsg("Network error loading venue photos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPhotos();
  }, [loadPhotos]);

  async function handleUploadFiles(files: File[]) {
    if (files.length === 0) return;
    setUploading(true);
    setStatusMsg("");
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const uploadRes = await fetch("/api/community/upload", {
          method: "POST",
          credentials: "include",
          body: fd,
        });
        const uploadData = (await uploadRes.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
        };
        if (!uploadRes.ok || !uploadData.url) {
          setStatusMsg(uploadData.error || "Upload failed.");
          continue;
        }
        const saveRes = await fetch("/api/venue-photos", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            venueSlug: "koi-kemang",
            url: uploadData.url,
          }),
        });
        if (!saveRes.ok) {
          const errData = (await saveRes.json().catch(() => ({}))) as { error?: string };
          setStatusMsg(errData.error || "Failed to save uploaded photo.");
        }
      }
      await loadPhotos();
    } finally {
      setUploading(false);
    }
  }

  async function setAsCover(id: string) {
    setStatusMsg("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/venue-photos/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCover: true }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMsg(errData.error || `Failed to set cover (${res.status}).`);
        return;
      }
      await loadPhotos();
    } finally {
      setBusyId(null);
    }
  }

  async function saveCaption(id: string) {
    setStatusMsg("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/venue-photos/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption: captions[id] ?? "" }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMsg(errData.error || `Failed to save caption (${res.status}).`);
        return;
      }
      setSavedCaptionId(id);
      setTimeout(() => setSavedCaptionId((cur) => (cur === id ? null : cur)), 2000);
      await loadPhotos();
    } finally {
      setBusyId(null);
    }
  }

  async function movePhoto(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= photos.length) return;
    const a = photos[index];
    const b = photos[targetIdx];
    setStatusMsg("");
    setBusyId(a.id);
    try {
      const [r1, r2] = await Promise.all([
        fetch(`/api/venue-photos/${a.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: b.sortOrder }),
        }),
        fetch(`/api/venue-photos/${b.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: a.sortOrder }),
        }),
      ]);
      if (!r1.ok || !r2.ok) {
        setStatusMsg("Failed to reorder photos.");
        return;
      }
      await loadPhotos();
    } finally {
      setBusyId(null);
    }
  }

  async function deletePhoto(id: string) {
    setStatusMsg("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/venue-photos/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMsg(errData.error || `Failed to delete photo (${res.status}).`);
        return;
      }
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      await loadPhotos();
    } catch {
      setStatusMsg("Network error deleting photo.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteMeetingMedia(m: MeetingMediaEntry, field: "imageUrl" | "videoUrl") {
    setMeetingError("");
    const key = `${m.id}:${field}`;
    setBusyMeetingKey(key);
    try {
      const res = await fetch(`/api/meetings/${m.id}`, {
        method: "PATCH",
        cache: "no-store",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: field === "imageUrl" ? null : m.imageUrl ?? null,
          videoUrl: field === "videoUrl" ? null : m.videoUrl ?? null,
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setMeetingError(errData.error || `Failed to delete meeting media (${res.status}).`);
        return;
      }
      setMeetingList((prev) =>
        prev
          .map((item) => (item.id === m.id ? { ...item, [field]: null } : item))
          .filter((item) => Boolean(item.imageUrl || item.videoUrl))
      );
      onRefresh?.();
    } catch {
      setMeetingError("Network error deleting meeting media.");
    } finally {
      setBusyMeetingKey(null);
    }
  }

  const showKoiSection = filter === "all" || filter === "koi-kemang";
  const visibleMeetings =
    filter === "all"
      ? meetingList
      : filter === "koi-kemang"
        ? []
        : meetingList.filter((m) => m.id === filter);

  return (
    <div className="space-y-5">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <span className="text-xs font-semibold text-[#1f1f1f]">{t.venuePhotos.filterAll}:</span>
        <select
          aria-label="Filter media"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full max-w-sm rounded-lg border border-slate-200 bg-[#f8f9fa] px-3 py-1.5 text-xs font-medium text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
        >
          <option value="all">{t.venuePhotos.filterAll}</option>
          <option value="koi-kemang">{t.venuePhotos.filterKoi}</option>
          {meetingList.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title} ({formatMeetingFormatLabel(m.format)})
            </option>
          ))}
        </select>
      </div>

      {/* Section 1: KOI Kemang Venue Album */}
      {showKoiSection && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#1f1f1f]">{t.venuePhotos.title}</h2>
              <p className="text-xs text-[#444746]">{t.venuePhotos.subtitle}</p>
            </div>
            <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b57d0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0]">
              <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
              <span>{uploading ? t.venuePhotos.uploading : t.venuePhotos.uploadPhotos}</span>
              <input
                type="file"
                multiple
                accept="image/*"
                disabled={uploading}
                className="hidden"
                onChange={(e) => {
                  const selected = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = "";
                  void handleUploadFiles(selected);
                }}
              />
            </label>
          </div>

          {statusMsg && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {statusMsg}
            </p>
          )}

          {loading ? (
            <p className="py-6 text-center text-xs text-[#444746]">Loading...</p>
          ) : photos.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#444746]">{t.venuePhotos.noPhotos}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#f8f9fa] p-3 text-xs"
                >
                  <div>
                    <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={photo.caption || `KOI Kemang photo ${idx + 1}`}
                        className="h-40 w-full object-cover"
                      />
                      {photo.isCover && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-[#0b57d0] px-2 py-0.5 text-[10px] font-semibold text-white">
                          <Star className="h-3 w-3 fill-white" />
                          <span>{t.venuePhotos.coverBadge}</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={captions[photo.id] ?? ""}
                        onChange={(e) =>
                          setCaptions((prev) => ({ ...prev, [photo.id]: e.target.value }))
                        }
                        placeholder={t.venuePhotos.captionPlaceholder}
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
                      />
                      <button
                        type="button"
                        disabled={busyId === photo.id}
                        onClick={() => void saveCaption(photo.id)}
                        className="inline-flex w-fit shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1f1f1f] hover:border-[#0b57d0] disabled:opacity-50"
                      >
                        {savedCaptionId === photo.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span>{t.venuePhotos.saved}</span>
                          </>
                        ) : (
                          <span>{t.venuePhotos.saveCaption}</span>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-200/80 pt-2.5">
                    <div className="flex items-center gap-1">
                      {!photo.isCover && (
                        <button
                          type="button"
                          disabled={busyId === photo.id}
                          onClick={() => void setAsCover(photo.id)}
                          className="inline-flex w-fit items-center gap-1 rounded-lg bg-[#e8f0fe] px-2.5 py-1 text-[11px] font-semibold text-[#0b57d0] hover:bg-[#d3e3fd] disabled:opacity-50"
                        >
                          <Star className="h-3 w-3" />
                          <span>{t.venuePhotos.setAsCover}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={idx === 0 || busyId === photo.id}
                        onClick={() => void movePhoto(idx, -1)}
                        aria-label={t.venuePhotos.moveUp}
                        title={t.venuePhotos.moveUp}
                        className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-white p-1.5 text-[#444746] hover:border-[#0b57d0] disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === photos.length - 1 || busyId === photo.id}
                        onClick={() => void movePhoto(idx, 1)}
                        aria-label={t.venuePhotos.moveDown}
                        title={t.venuePhotos.moveDown}
                        className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-white p-1.5 text-[#444746] hover:border-[#0b57d0] disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === photo.id}
                      onClick={() => void deletePhoto(photo.id)}
                      className="inline-flex w-fit items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{t.venuePhotos.deletePhoto}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Section 2: All Meeting Photos & Videos */}
      {filter !== "koi-kemang" && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <h2 className="text-sm font-bold text-[#1f1f1f]">{t.venuePhotos.meetingMediaTitle}</h2>
            <p className="text-xs text-[#444746]">{t.venuePhotos.meetingMediaSubtitle}</p>
          </div>

          {meetingError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {meetingError}
            </p>
          )}

          {visibleMeetings.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#444746]">
              {t.venuePhotos.noMeetingMedia}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleMeetings.flatMap((m) => {
                const items: Array<{ field: "imageUrl" | "videoUrl"; url: string }> = [];
                if (m.imageUrl) items.push({ field: "imageUrl", url: m.imageUrl });
                if (m.videoUrl) items.push({ field: "videoUrl", url: m.videoUrl });
                return items.map((item) => {
                  const key = `${m.id}:${item.field}`;
                  return (
                    <div
                      key={key}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#f8f9fa] p-3 text-xs"
                    >
                      <div>
                        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                          {item.field === "videoUrl" ? (
                            <video
                              src={item.url}
                              controls
                              playsInline
                              preload="metadata"
                              className="h-44 w-full bg-black"
                            />
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.url}
                              alt={m.title}
                              className="h-44 w-full object-cover"
                            />
                          )}
                        </div>
                        <p className="mt-2.5 font-bold text-[#1f1f1f]">{m.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#444746]">
                          {m.city} • {formatMeetingFormatLabel(m.format)} •{" "}
                          {formatDay(m.dayOfWeek, locale)} {m.time24}
                        </p>
                      </div>

                      <div className="mt-2.5 flex justify-end border-t border-slate-200/80 pt-2.5">
                        <button
                          type="button"
                          disabled={busyMeetingKey === key}
                          onClick={() => void deleteMeetingMedia(m, item.field)}
                          className="inline-flex w-fit items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>{t.venuePhotos.deletePhoto}</span>
                        </button>
                      </div>
                    </div>
                  );
                });
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
