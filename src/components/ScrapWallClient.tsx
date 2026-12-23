"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { compressAndUploadMedia } from "@/lib/client-media-compress";
import { MediaAttachmentFields } from "./MediaAttachmentFields";
import { MediaRenderer } from "./MediaRenderer";
import { MemberTagPicker } from "./MemberTagPicker";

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
  const [showMedia, setShowMedia] = useState(false);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);
  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function postScrap(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatusText("");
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

      const fullBody = caption.trim() ? `${body.trim()}\n${caption.trim()}` : body.trim();

      const res = await fetch("/api/community/scraps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId,
          body: fullBody,
          imageUrl,
          videoUrl,
          youtubeUrl: youtubeUrl.trim() || undefined,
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
      setTaggedUserIds([]);
      setStatusText("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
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

  return (
    <div className="space-y-4">
      <form onSubmit={postScrap} className="space-y-2.5 rounded-2xl bg-[#f0f4f9] p-4">
        <textarea
          required
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            isOwnProfile
              ? "Post an update or reflection on your wall..."
              : "Leave an encouraging scrap on this wall..."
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
              statusText={statusText}
              errorText={error}
              compact
              uploadLabel="Upload Image / Video"
              urlPlaceholder="Or paste Image / Video / YouTube URL"
            />

            {(mediaFile || youtubeUrl.trim()) && (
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
            {showMedia ? "Hide photo / video" : "+ Add photo / video"}
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-[#0b57d0] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
          >
            {saving ? "Compressing & Posting..." : "Post Scrap"}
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
                    Report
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
