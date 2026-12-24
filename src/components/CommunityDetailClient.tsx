"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pin } from "./Icons";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "./MediaAttachmentFields";
import { MediaRenderer } from "./MediaRenderer";
import { MemberTagPicker } from "./MemberTagPicker";
import { useLanguage } from "./LanguageProvider";

export function CommunityDetailClient({
  communityId,
  topics,
  polls,
  currentUserId,
  isPrivileged = false,
}: {
  communityId: string;
  currentUserId: string;
  isPrivileged?: boolean;
  topics: {
    id: string;
    title: string;
    body: string;
    imageUrl?: string | null;
    videoUrl?: string | null;
    youtubeUrl: string | null;
    pinned: boolean;
    createdAt: string;
    author: { id: string; displayName: string };
    replies: {
      id: string;
      body: string;
      imageUrl?: string | null;
      videoUrl?: string | null;
      youtubeUrl: string | null;
      createdAt: string;
      author: { id: string; displayName: string };
    }[];
  }[];
  polls: {
    id: string;
    question: string;
    creatorId: string | null;
    canDelete: boolean;
    userVoteOptionId: string | null;
    options: { id: string; label: string; voteCount: number }[];
  }[];
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [topicList, setTopicList] = useState(topics);
  useEffect(() => {
    setTopicList(topics);
  }, [topics]);
  const [pollList, setPollList] = useState(polls);
  useEffect(() => {
    setPollList(polls);
  }, [polls]);
  const [deletingPollId, setDeletingPollId] = useState<string | null>(null);
  const [pollDeleteError, setPollDeleteError] = useState<Record<string, string>>({});
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [topicUploaded, setTopicUploaded] =
    useState<UploadedMediaResult | null>(null);
  const [isTopicUploading, setIsTopicUploading] = useState(false);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [topicError, setTopicError] = useState("");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("");
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [replyFile, setReplyFile] = useState<Record<string, File | null>>({});
  const [replyUrl, setReplyUrl] = useState<Record<string, string>>({});
  const [replyUploaded, setReplyUploaded] = useState<
    Record<string, UploadedMediaResult | null>
  >({});
  const [replyUploading, setReplyUploading] = useState<Record<string, boolean>>(
    {}
  );
  const [replyError, setReplyError] = useState<Record<string, string>>({});
  const [replyBusy, setReplyBusy] = useState<Record<string, boolean>>({});

  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicTitle, setEditTopicTitle] = useState("");
  const [editTopicBody, setEditTopicBody] = useState("");
  const [editTopicFile, setEditTopicFile] = useState<File | null>(null);
  const [editTopicUrl, setEditTopicUrl] = useState("");
  const [editTopicUploaded, setEditTopicUploaded] = useState<UploadedMediaResult | null>(null);
  const [editTopicUploading, setEditTopicUploading] = useState(false);
  const [editTopicRemoveMedia, setEditTopicRemoveMedia] = useState(false);
  const [editTopicSaving, setEditTopicSaving] = useState(false);
  const [editTopicError, setEditTopicError] = useState("");
  const [deletingTopicId, setDeletingTopicId] = useState<string | null>(null);
  const [topicActionError, setTopicActionError] = useState<Record<string, string>>({});

  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editReplyBody, setEditReplyBody] = useState("");
  const [editReplyFile, setEditReplyFile] = useState<File | null>(null);
  const [editReplyUrl, setEditReplyUrl] = useState("");
  const [editReplyUploaded, setEditReplyUploaded] = useState<UploadedMediaResult | null>(null);
  const [editReplyUploading, setEditReplyUploading] = useState(false);
  const [editReplyRemoveMedia, setEditReplyRemoveMedia] = useState(false);
  const [editReplySaving, setEditReplySaving] = useState(false);
  const [editReplyError, setEditReplyError] = useState("");
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);
  const [replyActionError, setReplyActionError] = useState<Record<string, string>>({});

  async function createTopic(e: React.FormEvent) {
    e.preventDefault();
    if (isTopicUploading) return;
    setTopicError("");
    setUploading(true);
    try {
      const imageUrl =
        topicUploaded?.kind === "image" ? topicUploaded.url : undefined;
      const videoUrl =
        topicUploaded?.kind === "video" ? topicUploaded.url : undefined;

      const res = await fetch(`/api/community/groups/${communityId}/topics`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          imageUrl,
          videoUrl,
          youtubeUrl: topicUploaded ? undefined : youtubeUrl || undefined,
          taggedUserIds: taggedUserIds.length > 0 ? taggedUserIds : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setTopicError(data.error || "Failed to post topic.");
        return;
      }
      setTitle("");
      setBody("");
      setYoutubeUrl("");
      setMediaFile(null);
      setTopicUploaded(null);
      setTaggedUserIds([]);
      router.refresh();
    } catch (err) {
      setTopicError(err instanceof Error ? err.message : "Failed to post topic.");
    } finally {
      setUploading(false);
    }
  }

  async function createPoll(e: React.FormEvent) {
    e.preventDefault();
    const pollOptions = pollOptionsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch(`/api/community/groups/${communityId}/topics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pollQuestion, pollOptions }),
    });
    if (res.ok) {
      setPollQuestion("");
      setPollOptionsText("");
      router.refresh();
    }
  }

  async function vote(pollId: string, optionId: string) {
    await fetch(`/api/community/polls/${pollId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId }),
    });
    router.refresh();
  }

  async function deletePoll(pollId: string) {
    if (!window.confirm(t.books.deletePollConfirm)) return;
    setPollDeleteError((prev) => ({ ...prev, [pollId]: "" }));
    setDeletingPollId(pollId);
    try {
      const res = await fetch(
        `/api/community/groups/${communityId}/polls/${pollId}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPollDeleteError((prev) => ({
          ...prev,
          [pollId]: data.error || t.books.deletePollError,
        }));
        return;
      }
      setPollList((prev) => prev.filter((p) => p.id !== pollId));
      router.refresh();
    } catch {
      setPollDeleteError((prev) => ({
        ...prev,
        [pollId]: t.books.deletePollError,
      }));
    } finally {
      setDeletingPollId(null);
    }
  }

  async function replyTopic(topicId: string) {
    if (replyUploading[topicId]) return;
    const text = replyText[topicId]?.trim() || "";
    const uploaded = replyUploaded[topicId] ?? null;
    const url = replyUrl[topicId]?.trim() || "";
    if (!text && !uploaded && !url) return;

    setReplyError((prev) => ({ ...prev, [topicId]: "" }));
    setReplyBusy((prev) => ({ ...prev, [topicId]: true }));

    try {
      const imageUrl =
        uploaded?.kind === "image" ? uploaded.url : undefined;
      const videoUrl =
        uploaded?.kind === "video" ? uploaded.url : undefined;

      const res = await fetch(`/api/community/topics/${topicId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: text,
          imageUrl,
          videoUrl,
          youtubeUrl: uploaded ? undefined : url || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setReplyError((prev) => ({ ...prev, [topicId]: data.error || "Failed to post reply." }));
        return;
      }

      setReplyText((prev) => ({ ...prev, [topicId]: "" }));
      setReplyFile((prev) => ({ ...prev, [topicId]: null }));
      setReplyUrl((prev) => ({ ...prev, [topicId]: "" }));
      setReplyUploaded((prev) => ({ ...prev, [topicId]: null }));
      router.refresh();
    } catch (err) {
      setReplyError((prev) => ({
        ...prev,
        [topicId]: err instanceof Error ? err.message : "Failed to post reply.",
      }));
    } finally {
      setReplyBusy((prev) => ({ ...prev, [topicId]: false }));
    }
  }

  function startEditTopic(topic: (typeof topicList)[number]) {
    setEditingTopicId(topic.id);
    setEditTopicTitle(topic.title);
    setEditTopicBody(topic.body);
    setEditTopicFile(null);
    setEditTopicUrl("");
    setEditTopicUploaded(null);
    setEditTopicRemoveMedia(false);
    setEditTopicError("");
  }

  function cancelEditTopic() {
    if (editTopicSaving || editTopicUploading) return;
    setEditingTopicId(null);
    setEditTopicTitle("");
    setEditTopicBody("");
    setEditTopicFile(null);
    setEditTopicUrl("");
    setEditTopicUploaded(null);
    setEditTopicRemoveMedia(false);
    setEditTopicError("");
  }

  async function saveEditTopic(topic: (typeof topicList)[number]) {
    if (editTopicSaving || editTopicUploading) return;
    const trimmedTitle = editTopicTitle.trim();
    const trimmedBody = editTopicBody.trim();
    if (!trimmedTitle) {
      setEditTopicError(t.postActions.topicTitleRequired);
      return;
    }
    const hasExistingMedia =
      !editTopicRemoveMedia && Boolean(topic.imageUrl || topic.videoUrl || topic.youtubeUrl);
    const hasNewMedia = Boolean(editTopicUploaded || editTopicUrl.trim());
    if (!trimmedBody && !hasExistingMedia && !hasNewMedia) {
      setEditTopicError(t.postActions.contentOrMediaRequired);
      return;
    }

    setEditTopicError("");
    setEditTopicSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: trimmedTitle,
        body: trimmedBody,
      };
      if (editTopicUploaded) {
        payload.imageUrl = editTopicUploaded.kind === "image" ? editTopicUploaded.url : null;
        payload.videoUrl = editTopicUploaded.kind === "video" ? editTopicUploaded.url : null;
        payload.youtubeUrl = null;
      } else if (editTopicUrl.trim()) {
        payload.youtubeUrl = editTopicUrl.trim();
        payload.imageUrl = null;
        payload.videoUrl = null;
      } else if (editTopicRemoveMedia) {
        payload.removeMedia = true;
      }

      const res = await fetch(`/api/community/topics/${topic.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        topic?: Partial<(typeof topicList)[number]>;
      } | null;
      if (!res.ok || !data?.topic) {
        setEditTopicError(data?.error || t.postActions.editError);
        return;
      }
      setTopicList((prev) =>
        prev.map((item) => (item.id === topic.id ? { ...item, ...data.topic } : item))
      );
      setEditingTopicId(null);
      router.refresh();
    } catch {
      setEditTopicError(t.postActions.editError);
    } finally {
      setEditTopicSaving(false);
    }
  }

  async function deleteTopic(topicId: string) {
    if (deletingTopicId === topicId) return;
    if (!window.confirm(t.postActions.deleteConfirm)) return;
    setTopicActionError((prev) => ({ ...prev, [topicId]: "" }));
    setDeletingTopicId(topicId);
    try {
      const res = await fetch(`/api/community/topics/${topicId}`, { method: "DELETE" });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setTopicActionError((prev) => ({
          ...prev,
          [topicId]: data?.error || t.postActions.deleteError,
        }));
        return;
      }
      if (editingTopicId === topicId) setEditingTopicId(null);
      setTopicList((prev) => prev.filter((item) => item.id !== topicId));
      router.refresh();
    } catch {
      setTopicActionError((prev) => ({ ...prev, [topicId]: t.postActions.deleteError }));
    } finally {
      setDeletingTopicId(null);
    }
  }

  function startEditReply(reply: (typeof topicList)[number]["replies"][number]) {
    setEditingReplyId(reply.id);
    setEditReplyBody(reply.body);
    setEditReplyFile(null);
    setEditReplyUrl("");
    setEditReplyUploaded(null);
    setEditReplyRemoveMedia(false);
    setEditReplyError("");
  }

  function cancelEditReply() {
    if (editReplySaving || editReplyUploading) return;
    setEditingReplyId(null);
    setEditReplyBody("");
    setEditReplyFile(null);
    setEditReplyUrl("");
    setEditReplyUploaded(null);
    setEditReplyRemoveMedia(false);
    setEditReplyError("");
  }

  async function saveEditReply(
    topicId: string,
    reply: (typeof topicList)[number]["replies"][number]
  ) {
    if (editReplySaving || editReplyUploading) return;
    const trimmed = editReplyBody.trim();
    const hasExistingMedia =
      !editReplyRemoveMedia && Boolean(reply.imageUrl || reply.videoUrl || reply.youtubeUrl);
    const hasNewMedia = Boolean(editReplyUploaded || editReplyUrl.trim());
    if (!trimmed && !hasExistingMedia && !hasNewMedia) {
      setEditReplyError(t.postActions.contentOrMediaRequired);
      return;
    }

    setEditReplyError("");
    setEditReplySaving(true);
    try {
      const payload: Record<string, unknown> = { body: trimmed };
      if (editReplyUploaded) {
        payload.imageUrl = editReplyUploaded.kind === "image" ? editReplyUploaded.url : null;
        payload.videoUrl = editReplyUploaded.kind === "video" ? editReplyUploaded.url : null;
        payload.youtubeUrl = null;
      } else if (editReplyUrl.trim()) {
        payload.youtubeUrl = editReplyUrl.trim();
        payload.imageUrl = null;
        payload.videoUrl = null;
      } else if (editReplyRemoveMedia) {
        payload.removeMedia = true;
      }

      const res = await fetch(`/api/community/replies/${reply.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        reply?: Partial<(typeof topicList)[number]["replies"][number]>;
      } | null;
      if (!res.ok || !data?.reply) {
        setEditReplyError(data?.error || t.postActions.editError);
        return;
      }
      setTopicList((prev) =>
        prev.map((topicItem) =>
          topicItem.id === topicId
            ? {
                ...topicItem,
                replies: topicItem.replies.map((r) =>
                  r.id === reply.id ? { ...r, ...data.reply } : r
                ),
              }
            : topicItem
        )
      );
      setEditingReplyId(null);
      router.refresh();
    } catch {
      setEditReplyError(t.postActions.editError);
    } finally {
      setEditReplySaving(false);
    }
  }

  async function deleteReply(topicId: string, replyId: string) {
    if (deletingReplyId === replyId) return;
    if (!window.confirm(t.postActions.deleteConfirm)) return;
    setReplyActionError((prev) => ({ ...prev, [replyId]: "" }));
    setDeletingReplyId(replyId);
    try {
      const res = await fetch(`/api/community/replies/${replyId}`, { method: "DELETE" });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setReplyActionError((prev) => ({
          ...prev,
          [replyId]: data?.error || t.postActions.deleteError,
        }));
        return;
      }
      if (editingReplyId === replyId) setEditingReplyId(null);
      setTopicList((prev) =>
        prev.map((topicItem) =>
          topicItem.id === topicId
            ? { ...topicItem, replies: topicItem.replies.filter((r) => r.id !== replyId) }
            : topicItem
        )
      );
      router.refresh();
    } catch {
      setReplyActionError((prev) => ({ ...prev, [replyId]: t.postActions.deleteError }));
    } finally {
      setDeletingReplyId(null);
    }
  }

  async function reportContent(targetType: "TOPIC" | "REPLY", targetId: string) {
    const reason = window.prompt("Reason for reporting:");
    if (!reason?.trim()) return;
    await fetch("/api/community/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType, targetId, reason }),
    });
    alert("Reported to moderators.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Main Forum Topics */}
      <div className="space-y-6 lg:col-span-2">
        <form
          onSubmit={createTopic}
          className="space-y-3 rounded-3xl border border-blue-200/80 bg-white p-5"
        >
          <h2 className="text-sm font-semibold text-[#3b6ea5]">Start a Forum Topic</h2>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Topic title"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share your experience, strength, and hope..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <MediaAttachmentFields
            file={mediaFile}
            onFileChange={setMediaFile}
            url={youtubeUrl}
            onUrlChange={setYoutubeUrl}
            errorText={topicError}
            uploadLabel="Upload Image or Video (MP4/WebM)"
            uploadedMedia={topicUploaded}
            onUploadedChange={setTopicUploaded}
            onUploadingChange={setIsTopicUploading}
            testIdPrefix="topic-media"
          />
          {(mediaFile || topicUploaded || youtubeUrl.trim()) && (
            <MemberTagPicker selectedIds={taggedUserIds} onChange={setTaggedUserIds} compact />
          )}
          <button
            type="submit"
            disabled={uploading || isTopicUploading}
            className="rounded-full bg-[#3b6ea5] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
          >
            {isTopicUploading
              ? t.media.uploadingMedia
              : uploading
                ? "Posting..."
                : "Post Topic"}
          </button>
        </form>

        <div className="space-y-4">
          {topicList.map((topic) => {
            const isTopicAuthor = topic.author.id === currentUserId;
            const canModifyTopic = isTopicAuthor || isPrivileged;
            const isEditingTopic = editingTopicId === topic.id;
            const topicHasMedia = Boolean(
              topic.imageUrl || topic.videoUrl || topic.youtubeUrl
            );

            return (
              <article
                key={topic.id}
                className="rounded-3xl border border-blue-200/80 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-base font-semibold text-[#1f1f1f]">
                      {topic.pinned && <Pin strokeWidth={1.75} className="h-3.5 w-3.5 text-[#3b6ea5]" />}
                      <span>{topic.title}</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      by <strong className="text-[#3b6ea5]">{topic.author.displayName}</strong> •{" "}
                      {new Date(topic.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {canModifyTopic && !isEditingTopic && (
                      <button
                        type="button"
                        disabled={deletingTopicId === topic.id}
                        onClick={() => startEditTopic(topic)}
                        className="w-fit text-[11px] font-medium text-[#0b57d0] hover:underline disabled:opacity-50"
                      >
                        {t.postActions.edit}
                      </button>
                    )}
                    {canModifyTopic && (
                      <button
                        type="button"
                        disabled={deletingTopicId === topic.id}
                        onClick={() => deleteTopic(topic.id)}
                        className="w-fit text-[11px] font-medium text-red-600 hover:underline disabled:opacity-50"
                      >
                        {t.postActions.delete}
                      </button>
                    )}
                    {!isTopicAuthor && (
                      <button
                        type="button"
                        onClick={() => reportContent("TOPIC", topic.id)}
                        className="w-fit text-[11px] text-slate-400 hover:text-red-600"
                      >
                        {t.home.report}
                      </button>
                    )}
                  </div>
                </div>

                {isEditingTopic ? (
                  <div className="mt-3 space-y-2.5 rounded-2xl border border-slate-200 bg-[#f8f9fa] p-3">
                    <input
                      value={editTopicTitle}
                      onChange={(e) => setEditTopicTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#1f1f1f]"
                    />
                    <textarea
                      rows={3}
                      value={editTopicBody}
                      onChange={(e) => setEditTopicBody(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#1f1f1f]"
                    />
                    {topicHasMedia &&
                      !editTopicRemoveMedia &&
                      !editTopicUploaded &&
                      !editTopicUrl.trim() && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#444746]">
                          <span>{t.postActions.currentMediaAttached}</span>
                          <button
                            type="button"
                            onClick={() => setEditTopicRemoveMedia(true)}
                            className="w-fit text-xs font-medium text-red-600 hover:underline"
                          >
                            {t.postActions.removeMedia}
                          </button>
                        </div>
                      )}
                    <MediaAttachmentFields
                      file={editTopicFile}
                      onFileChange={(f) => {
                        setEditTopicFile(f);
                        if (f) setEditTopicRemoveMedia(false);
                      }}
                      url={editTopicUrl}
                      onUrlChange={(u) => {
                        setEditTopicUrl(u);
                        if (u.trim()) setEditTopicRemoveMedia(false);
                      }}
                      uploadedMedia={editTopicUploaded}
                      onUploadedChange={setEditTopicUploaded}
                      onUploadingChange={setEditTopicUploading}
                      compact
                      stacked
                    />
                    {editTopicError && (
                      <p role="alert" className="text-xs font-medium text-red-700">
                        {editTopicError}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={editTopicSaving || editTopicUploading}
                        onClick={() => saveEditTopic(topic)}
                        className="inline-flex w-fit items-center rounded-xl bg-[#0b57d0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
                      >
                        {editTopicUploading
                          ? t.media.uploadingMedia
                          : editTopicSaving
                            ? t.postActions.saving
                            : t.postActions.saveChanges}
                      </button>
                      <button
                        type="button"
                        disabled={editTopicSaving || editTopicUploading}
                        onClick={cancelEditTopic}
                        className="inline-flex w-fit items-center rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#444746] hover:bg-slate-100 disabled:opacity-50"
                      >
                        {t.postActions.cancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {topic.body && (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-[#444746]">{topic.body}</p>
                    )}
                    <MediaRenderer
                      imageUrl={topic.imageUrl}
                      videoUrl={topic.videoUrl}
                      youtubeUrl={topic.youtubeUrl}
                      alt={topic.title}
                    />
                  </>
                )}

                {topicActionError[topic.id] && (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                    {topicActionError[topic.id]}
                  </p>
                )}

                {/* Linear Orkut-style Replies with Image/Video support */}
                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                  {topic.replies.map((r) => {
                    const isReplyAuthor = r.author.id === currentUserId;
                    const canModifyReply = isReplyAuthor || isPrivileged;
                    const isEditingReply = editingReplyId === r.id;
                    const replyHasMedia = Boolean(r.imageUrl || r.videoUrl || r.youtubeUrl);

                    return (
                      <div key={r.id} className="rounded-2xl bg-[#f0f4f9] p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500">
                          <strong className="text-[#3b6ea5]">{r.author.displayName}</strong>
                          <div className="flex flex-wrap items-center gap-2">
                            {canModifyReply && !isEditingReply && (
                              <button
                                type="button"
                                disabled={deletingReplyId === r.id}
                                onClick={() => startEditReply(r)}
                                className="w-fit text-[10px] font-medium text-[#0b57d0] hover:underline disabled:opacity-50"
                              >
                                {t.postActions.edit}
                              </button>
                            )}
                            {canModifyReply && (
                              <button
                                type="button"
                                disabled={deletingReplyId === r.id}
                                onClick={() => deleteReply(topic.id, r.id)}
                                className="w-fit text-[10px] font-medium text-red-600 hover:underline disabled:opacity-50"
                              >
                                {t.postActions.delete}
                              </button>
                            )}
                            {!isReplyAuthor && (
                              <button
                                type="button"
                                onClick={() => reportContent("REPLY", r.id)}
                                className="w-fit text-[10px] hover:text-red-600"
                              >
                                {t.home.report}
                              </button>
                            )}
                          </div>
                        </div>

                        {isEditingReply ? (
                          <div className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
                            <textarea
                              rows={2}
                              value={editReplyBody}
                              onChange={(e) => setEditReplyBody(e.target.value)}
                              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-[#1f1f1f]"
                            />
                            {replyHasMedia &&
                              !editReplyRemoveMedia &&
                              !editReplyUploaded &&
                              !editReplyUrl.trim() && (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-[#444746]">
                                  <span>{t.postActions.currentMediaAttached}</span>
                                  <button
                                    type="button"
                                    onClick={() => setEditReplyRemoveMedia(true)}
                                    className="w-fit text-[11px] font-medium text-red-600 hover:underline"
                                  >
                                    {t.postActions.removeMedia}
                                  </button>
                                </div>
                              )}
                            <MediaAttachmentFields
                              file={editReplyFile}
                              onFileChange={(f) => {
                                setEditReplyFile(f);
                                if (f) setEditReplyRemoveMedia(false);
                              }}
                              url={editReplyUrl}
                              onUrlChange={(u) => {
                                setEditReplyUrl(u);
                                if (u.trim()) setEditReplyRemoveMedia(false);
                              }}
                              uploadedMedia={editReplyUploaded}
                              onUploadedChange={setEditReplyUploaded}
                              onUploadingChange={setEditReplyUploading}
                              compact
                              stacked
                            />
                            {editReplyError && (
                              <p role="alert" className="text-[11px] font-medium text-red-700">
                                {editReplyError}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={editReplySaving || editReplyUploading}
                                onClick={() => saveEditReply(topic.id, r)}
                                className="inline-flex w-fit items-center rounded-xl bg-[#0b57d0] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
                              >
                                {editReplyUploading
                                  ? t.media.uploadingMedia
                                  : editReplySaving
                                    ? t.postActions.saving
                                    : t.postActions.saveChanges}
                              </button>
                              <button
                                type="button"
                                disabled={editReplySaving || editReplyUploading}
                                onClick={cancelEditReply}
                                className="inline-flex w-fit items-center rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-[#444746] hover:bg-slate-100 disabled:opacity-50"
                              >
                                {t.postActions.cancel}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {r.body && <p className="mt-1 text-[#1f1f1f]">{r.body}</p>}
                            <MediaRenderer
                              imageUrl={r.imageUrl}
                              videoUrl={r.videoUrl}
                              youtubeUrl={r.youtubeUrl}
                              alt="Reply attachment"
                              compact
                            />
                          </>
                        )}

                        {replyActionError[r.id] && (
                          <p role="alert" className="mt-1 text-[11px] font-medium text-red-700">
                            {replyActionError[r.id]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                <div className="space-y-2 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                  <div className="flex gap-2">
                    <input
                      value={replyText[topic.id] || ""}
                      onChange={(e) =>
                        setReplyText((prev) => ({ ...prev, [topic.id]: e.target.value }))
                      }
                      placeholder="Write a reply..."
                      className="flex-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={Boolean(replyBusy[topic.id]) || Boolean(replyUploading[topic.id])}
                      onClick={() => replyTopic(topic.id)}
                      className="rounded-full bg-[#3b6ea5] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {replyUploading[topic.id]
                        ? t.media.uploadingMedia
                        : replyBusy[topic.id]
                          ? "Sending..."
                          : "Reply"}
                    </button>
                  </div>
                  <MediaAttachmentFields
                    file={replyFile[topic.id] ?? null}
                    onFileChange={(f) => setReplyFile((prev) => ({ ...prev, [topic.id]: f }))}
                    url={replyUrl[topic.id] || ""}
                    onUrlChange={(u) => setReplyUrl((prev) => ({ ...prev, [topic.id]: u }))}
                    errorText={replyError[topic.id]}
                    compact
                    uploadLabel="Attach Image / Video"
                    uploadedMedia={replyUploaded[topic.id] ?? null}
                    onUploadedChange={(m) =>
                      setReplyUploaded((prev) => ({ ...prev, [topic.id]: m }))
                    }
                    onUploadingChange={(u) =>
                      setReplyUploading((prev) => ({ ...prev, [topic.id]: u }))
                    }
                    testIdPrefix={`reply-media-${topic.id}`}
                  />
                </div>
              </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Polls Sidebar */}
      <aside className="space-y-4">
        <div className="rounded-3xl border border-blue-200/80 bg-white p-5">
          <h2 className="text-sm font-semibold text-[#3b6ea5]">Community Polls</h2>
          <div className="mt-3 space-y-4">
            {pollList.map((poll) => {
              const total = poll.options.reduce((s, o) => s + o.voteCount, 0);
              const showDelete =
                poll.canDelete || poll.creatorId === currentUserId;
              return (
                <div key={poll.id} className="rounded-2xl bg-[#f0f4f9] p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1f1f1f]">{poll.question}</p>
                    {showDelete && (
                      <button
                        type="button"
                        onClick={() => deletePoll(poll.id)}
                        disabled={deletingPollId === poll.id}
                        className="w-fit shrink-0 text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                      >
                        {t.books.deleteBook}
                      </button>
                    )}
                  </div>
                  {pollDeleteError[poll.id] && (
                    <p className="mt-1 text-xs font-medium text-red-700">
                      {pollDeleteError[poll.id]}
                    </p>
                  )}
                  <div className="mt-2.5 space-y-2">
                    {poll.options.map((opt) => {
                      const pct = total > 0 ? Math.round((opt.voteCount / total) * 100) : 0;
                      const picked = poll.userVoteOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => vote(poll.id, opt.id)}
                          className={`block w-full rounded-xl border p-2 text-left text-xs ${
                            picked
                              ? "border-[#3b6ea5] bg-blue-50 font-semibold"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex justify-between">
                            <span>{opt.label}</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-200">
                            <div
                              className="h-full bg-[#3b6ea5]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">{total} total votes</p>
                </div>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={createPoll}
          className="space-y-2 rounded-3xl border border-blue-200/80 bg-white p-5"
        >
          <h3 className="text-xs font-semibold text-[#3b6ea5]">Create a Poll</h3>
          <input
            required
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="Poll question..."
            className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
          />
          <textarea
            required
            rows={3}
            value={pollOptionsText}
            onChange={(e) => setPollOptionsText(e.target.value)}
            placeholder={"One option per line\nOption 1\nOption 2"}
            className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-[#d9468f] py-1.5 text-xs font-semibold text-white"
          >
            Launch Poll
          </button>
        </form>
      </aside>
    </div>
  );
}
