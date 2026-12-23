"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "./MediaAttachmentFields";
import { MediaRenderer } from "./MediaRenderer";
import { MemberTagPicker } from "./MemberTagPicker";
import { useLanguage } from "./LanguageProvider";

export function ScrapWallClient({
  recipientId,
  isOwnProfile = false,
  scraps,
}: {
  recipientId: string;
  isOwnProfile?: boolean;
  scraps: {
    id: string;
    body: string;
    imageUrl?: string | null;
    videoUrl?: string | null;
    youtubeUrl: string | null;
    createdAt: string;
    author: { id: string; displayName: string };
  }[];
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [caption, setCaption] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function postScrap(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia) return;
    setError("");
    setSaving(true);
    try {
      const imageUrl =
        uploadedMedia?.kind === "image" ? uploadedMedia.url : undefined;
      const videoUrl =
        uploadedMedia?.kind === "video" ? uploadedMedia.url : undefined;

      const fullBody = caption.trim() ? `${body.trim()}\n${caption.trim()}` : body.trim();

      const res = await fetch("/api/community/scraps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId,
          body: fullBody,
          imageUrl,
          videoUrl,
          youtubeUrl: uploadedMedia ? undefined : youtubeUrl.trim() || undefined,
          taggedUserIds: taggedUserIds.length > 0 ? taggedUserIds : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to post scrap.");
        return;
      }
      setBody("");
      setCaption("");
      setYoutubeUrl("");
      setMediaFile(null);
      setUploadedMedia(null);
      setTaggedUserIds([]);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post scrap.");
    } finally {
      setSaving(false);
    }
  }

  async function reportItem(targetId: string) {
    const reason = window.prompt("Why are you reporting this scrap?");
    if (!reason?.trim()) return;
    await fetch("/api/community/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "SCRAP", targetId, reason }),
    });
    alert("Report submitted to moderators. Thank you.");
  }

  const { t } = useLanguage();
  return (
    <div className="space-y-4">
      <form onSubmit={postScrap} className="space-y-2.5 rounded-2xl bg-[#f0f4f9] p-4">
        <textarea
          required
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            isOwnProfile ? t.home.selfWallPlaceholder : t.home.otherWallPlaceholder
          }
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        />

        {showMedia && (
          <div className="space-y-2.5">
            <MediaAttachmentFields
              file={mediaFile}
              onFileChange={setMediaFile}
              url={youtubeUrl}
              onUrlChange={setYoutubeUrl}
              errorText={error}
              uploadedMedia={uploadedMedia}
              onUploadedChange={setUploadedMedia}
              onUploadingChange={setIsUploadingMedia}
              compact
            />

            {(mediaFile || uploadedMedia || youtubeUrl.trim()) && (
              <MemberTagPicker selectedIds={taggedUserIds} onChange={setTaggedUserIds} compact />
            )}

            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Optional photo/video caption"
              className="w-full rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowMedia((v) => !v)}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#444746] hover:bg-slate-100"
          >
            {showMedia ? "×" : t.home.addMedia}
          </button>

          <button
            type="submit"
            disabled={saving || isUploadingMedia}
            className="rounded-full bg-[#0b57d0] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
          >
            {isUploadingMedia
              ? t.media.uploadingMedia
              : saving
                ? t.home.posting
                : t.home.postScrap}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {scraps.length === 0 ? (
          <p className="text-xs text-[#444746]">
            No scraps on this wall yet.{" "}
            <Link href="/community/members" className="font-semibold text-[#0b57d0] hover:underline">
              Browse members
            </Link>{" "}
            or jump into{" "}
            <Link href="/community/groups" className="font-semibold text-[#0b57d0] hover:underline">
              Communities
            </Link>
            .
          </p>
        ) : (
          scraps.map((s) => (
            <div key={s.id} className="rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <strong className="text-[#3b6ea5]">{s.author.displayName}</strong>
                <div className="flex items-center gap-2">
                  <span>{new Date(s.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" })}</span>
                  <button
                    type="button"
                    onClick={() => reportItem(s.id)}
                    className="text-[11px] text-slate-400 hover:text-red-600"
                  >
                    {t.home.report}
                  </button>
                </div>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#1f1f1f]">{s.body}</p>
              <MediaRenderer
                imageUrl={s.imageUrl}
                videoUrl={s.videoUrl}
                youtubeUrl={s.youtubeUrl}
                alt="Scrap attachment"
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
