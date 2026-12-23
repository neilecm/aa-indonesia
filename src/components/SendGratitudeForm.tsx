"use client";

import { useState } from "react";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "./MediaAttachmentFields";
import { useLanguage } from "./LanguageProvider";

export function SendGratitudeForm({ recipientId }: { recipientId: string }) {
  const { t } = useLanguage();
  const [body, setBody] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia) return;
    setError("");
    setSent(false);
    setSaving(true);
    try {
      const imageUrl =
        uploadedMedia?.kind === "image" ? uploadedMedia.url : undefined;
      const videoUrl =
        uploadedMedia?.kind === "video" ? uploadedMedia.url : undefined;

      const res = await fetch("/api/community/gratitude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId,
          body,
          imageUrl,
          videoUrl,
          youtubeUrl: uploadedMedia ? undefined : mediaUrl.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to send gratitude note.");
        return;
      }
      setBody("");
      setMediaFile(null);
      setMediaUrl("");
      setUploadedMedia(null);
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send gratitude note."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      <textarea
        required
        rows={2}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write a Gratitude Note (only shown if they approve it)..."
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
      />
      <MediaAttachmentFields
        file={mediaFile}
        onFileChange={setMediaFile}
        url={mediaUrl}
        onUrlChange={setMediaUrl}
        errorText={error}
        compact
        uploadLabel="Attach Image / Video"
        uploadedMedia={uploadedMedia}
        onUploadedChange={setUploadedMedia}
        onUploadingChange={setIsUploadingMedia}
        testIdPrefix="gratitude-media"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving || isUploadingMedia}
          className="rounded-lg bg-[#d9468f] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {isUploadingMedia
            ? t.media.uploadingMedia
            : saving
              ? "Sending..."
              : "Send Gratitude Note"}
        </button>
        {sent && (
          <span className="text-xs font-semibold text-emerald-700">
            Sent for their approval!
          </span>
        )}
      </div>
    </form>
  );
}
