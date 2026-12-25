"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Check, ShieldCheck, Trash2 } from "./Icons";
import { getSafeVideoEmbedUrl } from "@/lib/youtube";

export interface PendingTagItem {
  id: string;
  mediaUrl: string;
  targetType: string;
  targetId: string;
  taggedBy: { id: string; displayName: string };
  albumPhoto?: {
    id: string;
    caption: string | null;
    imageUrl: string | null;
    videoUrl: string | null;
    youtubeUrl?: string | null;
    album: { id: string; title: string };
  } | null;
  scrap?: {
    id: string;
    body: string;
    imageUrl: string | null;
    videoUrl: string | null;
    youtubeUrl: string | null;
  } | null;
}

export function TagApprovalsClient({
  pendingTags,
  onChanged,
}: {
  pendingTags: PendingTagItem[];
  onChanged?: () => void | Promise<void>;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; caption?: string | null } | null>(
    null
  );

  useEffect(() => {
    if (!zoomedPhoto) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setZoomedPhoto(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomedPhoto]);

  if (pendingTags.length === 0) return null;

  async function decide(id: string, action: "APPROVE" | "REJECT") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/community/tags/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        if (onChanged) await onChanged();
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <section className="rounded-3xl border border-amber-200 bg-amber-50/75 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-950">
          <ShieldCheck strokeWidth={1.75} className="h-4 w-4 text-amber-700" />
          <span>Pending Photo &amp; Video Tag Approvals ({pendingTags.length})</span>
        </h2>
        <p className="mt-1 text-xs text-amber-900">
          To protect your anonymity, tagged images and videos stay hidden from other members unless you
          explicitly approve them below.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {pendingTags.map((t) => {
            const imageUrl = t.albumPhoto
              ? t.albumPhoto.imageUrl
              : t.scrap
                ? t.scrap.imageUrl
                : t.mediaUrl.startsWith("/api/media/")
                  ? t.mediaUrl
                  : null;
            const videoUrl = t.albumPhoto?.videoUrl ?? t.scrap?.videoUrl ?? null;
            const youtubeUrl = t.albumPhoto?.youtubeUrl ?? t.scrap?.youtubeUrl ?? null;
            const embedUrl = getSafeVideoEmbedUrl(youtubeUrl);
            const caption = t.albumPhoto?.caption ?? t.scrap?.body ?? null;

            return (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-white p-4 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#3b6ea5]">
                      Tagged by {t.taggedBy.displayName}
                    </span>
                    {t.albumPhoto?.album?.title && (
                      <span className="rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[10px] text-[#444746]">
                        Album: {t.albumPhoto.album.title}
                      </span>
                    )}
                  </div>
                  {caption && <p className="mt-1 text-[#444746]">{caption}</p>}

                  <div className="mt-3 space-y-2">
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setZoomedPhoto({ url: imageUrl, caption })}
                        className="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-left focus:outline-none focus:ring-2 focus:ring-[#0b57d0]"
                        aria-label="Open full-size tagged photo"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imageUrl}
                          alt={caption || "Tagged media preview"}
                          className="max-h-72 w-full object-contain transition group-hover:opacity-95"
                        />
                        <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Click to zoom
                        </span>
                      </button>
                    )}

                    {videoUrl && (
                      <video
                        src={videoUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="max-h-72 w-full rounded-xl bg-black"
                      />
                    )}

                    {embedUrl && (
                      <div className="aspect-video w-full overflow-hidden rounded-xl">
                        <iframe
                          src={embedUrl}
                          title={caption || "Tagged video preview"}
                          className="h-full w-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => decide(t.id, "APPROVE")}
                    className="inline-flex w-fit items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Check strokeWidth={2} className="h-3.5 w-3.5" />
                    <span>Approve Tag</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => decide(t.id, "REJECT")}
                    className="inline-flex w-fit items-center gap-1 rounded-full bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" />
                    <span>Decline &amp; Keep Hidden</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {zoomedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-size tagged photo"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
          onClick={() => setZoomedPhoto(null)}
        >
          <div
            className="mb-3 flex w-full max-w-4xl justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedPhoto(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
              <span>Close</span>
            </button>
          </div>
          <div
            className="flex max-h-[82vh] max-w-4xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomedPhoto.url}
              alt={zoomedPhoto.caption || "Tagged photo"}
              className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain"
            />
            {zoomedPhoto.caption && (
              <p className="mt-2.5 text-center text-xs text-slate-200">{zoomedPhoto.caption}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
