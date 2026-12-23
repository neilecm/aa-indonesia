"use client";

import { useState } from "react";
import { compressAndUploadMedia } from "@/lib/client-media-compress";
import { MediaAttachmentFields } from "./MediaAttachmentFields";

export function SendGratitudeForm({ recipientId }: { recipientId: string }) {
  const [body, setBody] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatusText("");
    setSent(false);
    setSaving(true);
    try {
      let imageUrl: string | undefined;
      let videoUrl: string | undefined;

      if (mediaFile) {
        const uploaded = await compressAndUploadMedia(mediaFile, {
          onStage: setStatusText,
        });
        if (uploaded.kind === "video") videoUrl = uploaded.url;
        else imageUrl = uploaded.url;
      }

      const res = await fetch("/api/community/gratitude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId,
          body,
          imageUrl,
          videoUrl,
          youtubeUrl: mediaUrl.trim() || undefined,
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
      setStatusText("");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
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
        statusText={statusText}
        errorText={error}
        compact
        uploadLabel="Attach Image / Video"
        urlPlaceholder="Optional Image/Video/YouTube URL"
        testIdPrefix="gratitude-media"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#d9468f] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {saving ? "Compressing & Sending..." : "Send Gratitude Note"}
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
