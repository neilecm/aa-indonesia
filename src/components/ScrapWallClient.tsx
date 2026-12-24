"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Users } from "lucide-react";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "./MediaAttachmentFields";
import { MediaRenderer } from "./MediaRenderer";
import { MemberTagPicker } from "./MemberTagPicker";
import { useLanguage } from "./LanguageProvider";

export interface ScrapItem {
  id: string;
  body: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl: string | null;
  isPublic?: boolean;
  createdAt: string;
  author: { id: string; displayName: string };
}

export function ScrapWallClient({
  recipientId,
  currentUserId,
  isPrivileged = false,
  isOwnProfile = false,
  scraps,
}: {
  recipientId: string;
  currentUserId?: string;
  isPrivileged?: boolean;
  isOwnProfile?: boolean;
  scraps: ScrapItem[];
}) {
  const router = useRouter();
  const { t } = useLanguage();

  const [scrapList, setScrapList] = useState<ScrapItem[]>(scraps);
  useEffect(() => {
    setScrapList(scraps);
  }, [scraps]);

  const [body, setBody] = useState("");
  const [caption, setCaption] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [editUploaded, setEditUploaded] = useState<UploadedMediaResult | null>(null);
  const [editUploading, setEditUploading] = useState(false);
  const [editRemoveMedia, setEditRemoveMedia] = useState(false);
  const [editIsPublic, setEditIsPublic] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});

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
          isPublic,
          taggedUserIds: taggedUserIds.length > 0 ? taggedUserIds : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string; scrap?: ScrapItem };
      if (!res.ok) {
        setError(data.error || "Failed to post scrap.");
        return;
      }
      if (data.scrap) {
        setScrapList((prev) => [data.scrap!, ...prev]);
      }
      setBody("");
      setCaption("");
      setYoutubeUrl("");
      setMediaFile(null);
      setUploadedMedia(null);
      setIsPublic(false);
      setTaggedUserIds([]);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post scrap.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(s: ScrapItem) {
    setEditingId(s.id);
    setEditBody(s.body);
    setEditFile(null);
    setEditUrl("");
    setEditUploaded(null);
    setEditRemoveMedia(false);
    setEditIsPublic(Boolean(s.isPublic));
    setEditError("");
  }

  function cancelEdit() {
    if (editSaving || editUploading) return;
    setEditingId(null);
    setEditBody("");
    setEditFile(null);
    setEditUrl("");
    setEditUploaded(null);
    setEditRemoveMedia(false);
    setEditIsPublic(false);
    setEditError("");
  }

  async function saveEdit(s: ScrapItem) {
    if (editSaving || editUploading) return;
    const trimmed = editBody.trim();
    const hasExistingMedia =
      !editRemoveMedia && Boolean(s.imageUrl || s.videoUrl || s.youtubeUrl);
    const hasNewMedia = Boolean(editUploaded || editUrl.trim());

    if (!trimmed && !hasExistingMedia && !hasNewMedia) {
      setEditError(t.postActions.contentOrMediaRequired);
      return;
    }

    setEditError("");
    setEditSaving(true);
    try {
      const payload: Record<string, unknown> = {
        body: trimmed,
        isPublic: editIsPublic,
      };
      if (editUploaded) {
        payload.imageUrl = editUploaded.kind === "image" ? editUploaded.url : null;
        payload.videoUrl = editUploaded.kind === "video" ? editUploaded.url : null;
        payload.youtubeUrl = null;
      } else if (editUrl.trim()) {
        payload.youtubeUrl = editUrl.trim();
        payload.imageUrl = null;
        payload.videoUrl = null;
      } else if (editRemoveMedia) {
        payload.removeMedia = true;
      }

      const res = await fetch(`/api/community/scraps/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        scrap?: ScrapItem;
      } | null;
      if (!res.ok || !data?.scrap) {
        setEditError(data?.error || t.postActions.editError);
        return;
      }
      setScrapList((prev) => prev.map((item) => (item.id === s.id ? data.scrap! : item)));
      setEditingId(null);
      setEditFile(null);
      setEditUrl("");
      setEditUploaded(null);
      setEditRemoveMedia(false);
      router.refresh();
    } catch {
      setEditError(t.postActions.editError);
    } finally {
      setEditSaving(false);
    }
  }

  async function toggleVisibility(s: ScrapItem) {
    if (busyId === s.id) return;
    setRowError((prev) => ({ ...prev, [s.id]: "" }));
    setBusyId(s.id);
    try {
      const res = await fetch(`/api/community/scraps/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: !Boolean(s.isPublic) }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        scrap?: ScrapItem;
      } | null;
      if (!res.ok || !data?.scrap) {
        setRowError((prev) => ({
          ...prev,
          [s.id]: data?.error || t.postActions.visibilityError,
        }));
        return;
      }
      setScrapList((prev) => prev.map((item) => (item.id === s.id ? data.scrap! : item)));
      router.refresh();
    } catch {
      setRowError((prev) => ({ ...prev, [s.id]: t.postActions.visibilityError }));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteScrap(id: string) {
    if (busyId === id) return;
    if (!window.confirm(t.postActions.deleteConfirm)) return;
    setRowError((prev) => ({ ...prev, [id]: "" }));
    setBusyId(id);
    try {
      const res = await fetch(`/api/community/scraps/${id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setRowError((prev) => ({
          ...prev,
          [id]: data?.error || t.postActions.deleteError,
        }));
        return;
      }
      if (editingId === id) {
        setEditingId(null);
      }
      setScrapList((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } catch {
      setRowError((prev) => ({ ...prev, [id]: t.postActions.deleteError }));
    } finally {
      setBusyId(null);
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
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMedia((v) => !v)}
              className="w-fit rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#444746] hover:bg-slate-100"
            >
              {showMedia ? "×" : t.home.addMedia}
            </button>

            <div
              role="group"
              aria-label="Scrap visibility"
              className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                data-testid="create-scrap-private"
                className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  !isPublic
                    ? "bg-[#1f1f1f] text-white"
                    : "text-[#444746] hover:text-[#1f1f1f]"
                }`}
              >
                <Lock className="h-3 w-3" />
                <span>{t.postActions.privateLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                data-testid="create-scrap-fellowship"
                className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  isPublic
                    ? "bg-[#0b57d0] text-white"
                    : "text-[#444746] hover:text-[#0b57d0]"
                }`}
              >
                <Users className="h-3 w-3" />
                <span>{t.postActions.fellowshipLabel}</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || isUploadingMedia}
            className="w-fit rounded-full bg-[#0b57d0] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
          >
            {isUploadingMedia
              ? t.media.uploadingMedia
              : saving
                ? t.home.posting
                : t.home.postScrap}
          </button>
        </div>
      </form>

      <div className="space-y-3" data-testid="scrap-wall-list">
        {scrapList.length === 0 ? (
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
          scrapList.map((s) => {
            const isAuthor = Boolean(currentUserId && s.author.id === currentUserId);
            const isRecipient = Boolean(currentUserId && recipientId === currentUserId);
            const canEdit = isAuthor || isPrivileged;
            const canDelete = isAuthor || isRecipient || isPrivileged;
            const isEditing = editingId === s.id;
            const hasExistingMedia = Boolean(s.imageUrl || s.videoUrl || s.youtubeUrl);
            const scrapPublic = Boolean(s.isPublic);

            return (
              <div
                key={s.id}
                data-testid={`scrap-card-${s.id}`}
                className="rounded-2xl border border-slate-200/80 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[#3b6ea5]">{s.author.displayName}</strong>
                    {canEdit ? (
                      <button
                        type="button"
                        disabled={busyId === s.id}
                        onClick={() => toggleVisibility(s)}
                        data-testid={`toggle-scrap-vis-${s.id}`}
                        className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition disabled:opacity-50 ${
                          scrapPublic
                            ? "border border-[#0b57d0]/25 bg-[#e8f0fe] text-[#0b57d0] hover:bg-[#d2e3fc]"
                            : "border border-slate-200 bg-slate-100 text-[#444746] hover:bg-slate-200"
                        }`}
                      >
                        {scrapPublic ? (
                          <>
                            <Users className="h-3 w-3" />
                            <span>{t.postActions.fellowshipLabel}</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" />
                            <span>{t.postActions.privateLabel}</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span
                        data-testid={`scrap-vis-badge-${s.id}`}
                        className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          scrapPublic
                            ? "border border-[#0b57d0]/25 bg-[#e8f0fe] text-[#0b57d0]"
                            : "border border-slate-200 bg-slate-100 text-[#444746]"
                        }`}
                      >
                        {scrapPublic ? (
                          <>
                            <Users className="h-3 w-3" />
                            <span>{t.postActions.fellowshipLabel}</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" />
                            <span>{t.postActions.privateLabel}</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span>
                      {new Date(s.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" })}
                    </span>
                    {canEdit && !isEditing && (
                      <button
                        type="button"
                        disabled={busyId === s.id}
                        onClick={() => startEdit(s)}
                        data-testid={`edit-scrap-${s.id}`}
                        className="w-fit text-[11px] font-medium text-[#0b57d0] hover:underline disabled:opacity-50"
                      >
                        {t.postActions.edit}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={busyId === s.id}
                        onClick={() => deleteScrap(s.id)}
                        data-testid={`delete-scrap-${s.id}`}
                        className="w-fit text-[11px] font-medium text-red-600 hover:underline disabled:opacity-50"
                      >
                        {t.postActions.delete}
                      </button>
                    )}
                    {!isAuthor && (
                      <button
                        type="button"
                        onClick={() => reportItem(s.id)}
                        className="w-fit text-[11px] text-slate-400 hover:text-red-600"
                      >
                        {t.home.report}
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-[#f8f9fa] p-3">
                    <textarea
                      rows={3}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      data-testid={`edit-scrap-textarea-${s.id}`}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#1f1f1f]"
                    />

                    {hasExistingMedia && !editRemoveMedia && !editUploaded && !editUrl.trim() && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#444746]">
                        <span>{t.postActions.currentMediaAttached}</span>
                        <button
                          type="button"
                          onClick={() => setEditRemoveMedia(true)}
                          className="w-fit text-xs font-medium text-red-600 hover:underline"
                        >
                          {t.postActions.removeMedia}
                        </button>
                      </div>
                    )}

                    <MediaAttachmentFields
                      file={editFile}
                      onFileChange={(f) => {
                        setEditFile(f);
                        if (f) setEditRemoveMedia(false);
                      }}
                      url={editUrl}
                      onUrlChange={(u) => {
                        setEditUrl(u);
                        if (u.trim()) setEditRemoveMedia(false);
                      }}
                      uploadedMedia={editUploaded}
                      onUploadedChange={setEditUploaded}
                      onUploadingChange={setEditUploading}
                      compact
                      stacked
                    />

                    <div
                      role="group"
                      aria-label="Edit scrap visibility"
                      className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-white p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setEditIsPublic(false)}
                        className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                          !editIsPublic
                            ? "bg-[#1f1f1f] text-white"
                            : "text-[#444746] hover:text-[#1f1f1f]"
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        <span>{t.postActions.privateLabel}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditIsPublic(true)}
                        className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                          editIsPublic
                            ? "bg-[#0b57d0] text-white"
                            : "text-[#444746] hover:text-[#0b57d0]"
                        }`}
                      >
                        <Users className="h-3 w-3" />
                        <span>{t.postActions.fellowshipLabel}</span>
                      </button>
                    </div>

                    {editError && (
                      <p role="alert" className="text-xs font-medium text-red-700">
                        {editError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={editSaving || editUploading}
                        onClick={() => saveEdit(s)}
                        data-testid={`save-scrap-${s.id}`}
                        className="inline-flex w-fit items-center rounded-xl bg-[#0b57d0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
                      >
                        {editUploading
                          ? t.media.uploadingMedia
                          : editSaving
                            ? t.postActions.saving
                            : t.postActions.saveChanges}
                      </button>
                      <button
                        type="button"
                        disabled={editSaving || editUploading}
                        onClick={cancelEdit}
                        className="inline-flex w-fit items-center rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#444746] hover:bg-slate-100 disabled:opacity-50"
                      >
                        {t.postActions.cancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {s.body && (
                      <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#1f1f1f]">{s.body}</p>
                    )}
                    <MediaRenderer
                      imageUrl={s.imageUrl}
                      videoUrl={s.videoUrl}
                      youtubeUrl={s.youtubeUrl}
                      alt="Scrap attachment"
                    />
                  </>
                )}

                {rowError[s.id] && (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                    {rowError[s.id]}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
