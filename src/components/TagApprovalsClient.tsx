"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ShieldCheck, Trash2 } from "./Icons";
import { MediaRenderer } from "./MediaRenderer";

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
          const isVideo = Boolean(t.albumPhoto?.videoUrl);
          const imageUrl = t.albumPhoto
            ? t.albumPhoto.imageUrl
            : isVideo
              ? null
              : t.mediaUrl.startsWith("/api/media/")
                ? t.mediaUrl
                : null;
          const videoUrl = t.albumPhoto?.videoUrl ?? null;
          const youtubeUrl = t.albumPhoto?.youtubeUrl ?? null;

          return (
            <div
              key={t.id}
              className="rounded-2xl border border-amber-200/80 bg-white p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#3b6ea5]">
                  Tagged by {t.taggedBy.displayName}
                </span>
                {t.albumPhoto?.album?.title && (
                  <span className="rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[10px] text-[#444746]">
                    Album: {t.albumPhoto.album.title}
                  </span>
                )}
              </div>
              {t.albumPhoto?.caption && (
                <p className="mt-1 text-[#444746]">{t.albumPhoto.caption}</p>
              )}

              <MediaRenderer
                imageUrl={imageUrl}
                videoUrl={videoUrl}
                youtubeUrl={youtubeUrl}
                alt="Tagged media preview"
                compact
              />

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === t.id}
                  onClick={() => decide(t.id, "APPROVE")}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check strokeWidth={2} className="h-3.5 w-3.5" />
                  <span>Approve Tag</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === t.id}
                  onClick={() => decide(t.id, "REJECT")}
                  className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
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
  );
}
