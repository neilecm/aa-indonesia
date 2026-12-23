"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "./MediaAttachmentFields";
import { MediaRenderer } from "./MediaRenderer";
import { useLanguage } from "./LanguageProvider";

export interface BookDetailPost {
  id: string;
  content: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  createdAt: string;
  author: { id: string; displayName: string };
}

export interface BookDetailPoll {
  id: string;
  question: string;
  creatorId: string;
  canDelete: boolean;
  userVoteOptionId: string | null;
  options: { id: string; label: string; voteCount: number }[];
}

export interface BookDetailData {
  id: string;
  title: string;
  authorName: string;
  category: string;
  reflection: string;
  rating: number;
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  user: { id: string; displayName: string };
}

export function BookDetailClient({
  book,
  posts,
  polls,
  currentUserId,
  isPrivileged,
}: {
  book: BookDetailData;
  posts: BookDetailPost[];
  polls: BookDetailPoll[];
  currentUserId: string;
  isPrivileged: boolean;
}) {
  const router = useRouter();
  const { t } = useLanguage();

  const [content, setContent] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [postError, setPostError] = useState("");
  const [posting, setPosting] = useState(false);

  const [pollList, setPollList] = useState<BookDetailPoll[]>(polls);
  useEffect(() => {
    setPollList(polls);
  }, [polls]);

  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("");
  const [pollError, setPollError] = useState("");
  const [creatingPoll, setCreatingPoll] = useState(false);

  const [deletingBook, setDeletingBook] = useState(false);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [deletingPollId, setDeletingPollId] = useState<string | null>(null);
  const [pollDeleteError, setPollDeleteError] = useState<Record<string, string>>({});
  const [votingPollId, setVotingPollId] = useState<string | null>(null);

  const canDeleteBook = book.user.id === currentUserId || isPrivileged;

  async function handleDeleteBook() {
    setDeletingBook(true);
    try {
      const res = await fetch(`/api/community/books/${book.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/community/books");
        router.refresh();
      }
    } finally {
      setDeletingBook(false);
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia) return;
    setPostError("");
    setPosting(true);
    try {
      const imageUrl =
        uploadedMedia?.kind === "image" ? uploadedMedia.url : undefined;
      const videoUrl =
        uploadedMedia?.kind === "video" ? uploadedMedia.url : undefined;

      const res = await fetch(`/api/community/books/${book.id}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          imageUrl,
          videoUrl,
          youtubeUrl: uploadedMedia ? undefined : mediaUrl.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPostError(data.error || "Failed to post note.");
        return;
      }
      setContent("");
      setMediaFile(null);
      setMediaUrl("");
      setUploadedMedia(null);
      router.refresh();
    } catch (err) {
      setPostError(err instanceof Error ? err.message : "Failed to post note.");
    } finally {
      setPosting(false);
    }
  }

  async function handleDeletePost(postId: string) {
    setDeletingPostId(postId);
    try {
      const res = await fetch(`/api/community/books/${book.id}/posts/${postId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setDeletingPostId(null);
    }
  }

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault();
    setPollError("");
    const options = pollOptionsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (options.length < 2 || options.length > 4) {
      setPollError("Please enter between 2 and 4 options (one per line).");
      return;
    }

    setCreatingPoll(true);
    try {
      const res = await fetch(`/api/community/books/${book.id}/polls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: pollQuestion, options }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPollError(data.error || "Failed to create poll.");
        return;
      }
      setPollQuestion("");
      setPollOptionsText("");
      router.refresh();
    } finally {
      setCreatingPoll(false);
    }
  }

  async function handleVote(pollId: string, optionId: string) {
    setVotingPollId(pollId);
    try {
      const res = await fetch(
        `/api/community/books/${book.id}/polls/${pollId}/vote`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ optionId }),
        }
      );
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setVotingPollId(null);
    }
  }

  async function handleDeletePoll(pollId: string) {
    if (!window.confirm(t.books.deletePollConfirm)) return;
    setPollDeleteError((prev) => ({ ...prev, [pollId]: "" }));
    setDeletingPollId(pollId);
    try {
      const res = await fetch(`/api/community/books/${book.id}/polls/${pollId}`, {
        method: "DELETE",
      });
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

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/community/books"
            className="text-xs font-medium text-[#0b57d0] hover:underline"
          >
            {t.books.backToBookshelf}
          </Link>
          {canDeleteBook && (
            <button
              type="button"
              onClick={handleDeleteBook}
              disabled={deletingBook}
              className="w-fit rounded-xl border border-red-200 bg-white px-3 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              {t.books.deleteBook}
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-[11px] font-semibold text-[#0b57d0]">
            {book.category}
          </span>
          <span className="text-xs font-bold text-amber-500">
            {"★".repeat(book.rating)}
          </span>
        </div>

        <h1 className="mt-2 text-2xl font-semibold text-[#1f1f1f]">
          {book.title}
        </h1>
        <p className="mt-0.5 text-xs text-[#444746]">
          {t.books.byAuthor} {book.authorName} • {t.books.sharedBy}{" "}
          <strong className="text-[#1f1f1f]">{book.user.displayName}</strong>
        </p>
        <p className="mt-3 text-sm text-[#444746]">{book.reflection}</p>

        <MediaRenderer
          imageUrl={book.imageUrl}
          videoUrl={book.videoUrl}
          youtubeUrl={book.youtubeUrl}
          alt={book.title}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Reading Discussion */}
        <div className="space-y-4 lg:col-span-2">
          <form
            onSubmit={handleCreatePost}
            className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-6"
          >
            <h2 className="text-base font-semibold text-[#1f1f1f]">
              {t.books.readingDiscussion}
            </h2>
            <textarea
              required
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t.books.postPlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#1f1f1f] placeholder:text-slate-400 focus:border-[#0b57d0] focus:outline-none"
            />
            <MediaAttachmentFields
              file={mediaFile}
              onFileChange={setMediaFile}
              url={mediaUrl}
              onUrlChange={setMediaUrl}
              errorText={postError}
              uploadedMedia={uploadedMedia}
              onUploadedChange={setUploadedMedia}
              onUploadingChange={setIsUploadingMedia}
              compact
            />
            <button
              type="submit"
              disabled={posting || isUploadingMedia}
              className="inline-flex w-fit items-center rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50"
            >
              {isUploadingMedia
                ? t.media.uploadingMedia
                : posting
                  ? t.books.posting
                  : t.books.postButton}
            </button>
          </form>

          {posts.length === 0 ? (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-xs text-[#444746]">
              {t.books.noPosts}
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((post) => {
                const canDeletePost =
                  post.author.id === currentUserId || isPrivileged;
                return (
                  <article
                    key={post.id}
                    className="rounded-3xl border border-slate-200/80 bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs text-[#444746]">
                        <Link
                          href={`/community/members/${post.author.id}`}
                          className="font-semibold text-[#1f1f1f] hover:text-[#0b57d0] hover:underline"
                        >
                          {post.author.displayName}
                        </Link>{" "}
                        •{" "}
                        <span>
                          {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {canDeletePost && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          disabled={deletingPostId === post.id}
                          className="w-fit text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                          {t.books.deleteBook}
                        </button>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[#1f1f1f]">
                      {post.content}
                    </p>
                    <MediaRenderer
                      imageUrl={post.imageUrl}
                      videoUrl={post.videoUrl}
                      youtubeUrl={post.youtubeUrl}
                      alt={post.author.displayName}
                      compact
                    />
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Book Polls */}
        <div className="space-y-4">
          <form
            onSubmit={handleCreatePoll}
            className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-6"
          >
            <h2 className="text-base font-semibold text-[#1f1f1f]">
              {t.books.bookPolls}
            </h2>
            <input
              required
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder={t.books.pollQuestionPlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1f1f1f] placeholder:text-slate-400 focus:border-[#0b57d0] focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={pollOptionsText}
              onChange={(e) => setPollOptionsText(e.target.value)}
              placeholder={t.books.pollOptionsPlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1f1f1f] placeholder:text-slate-400 focus:border-[#0b57d0] focus:outline-none"
            />
            {pollError && (
              <p className="text-xs font-medium text-red-700">{pollError}</p>
            )}
            <button
              type="submit"
              disabled={creatingPoll}
              className="inline-flex w-fit items-center rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50"
            >
              {creatingPoll ? t.books.creatingPoll : t.books.createPoll}
            </button>
          </form>

          {pollList.length === 0 ? (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 text-xs text-[#444746]">
              {t.books.noPolls}
            </div>
          ) : (
            pollList.map((poll) => {
              const totalVotes = poll.options.reduce(
                (sum, opt) => sum + opt.voteCount,
                0
              );
              const showDelete =
                poll.canDelete || poll.creatorId === currentUserId || isPrivileged;
              return (
                <div
                  key={poll.id}
                  className="space-y-2.5 rounded-3xl border border-slate-200/80 bg-white p-5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1f1f1f]">
                      {poll.question}
                    </h3>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[11px] text-[#444746]">
                        {totalVotes}{" "}
                        {totalVotes === 1 ? t.books.voteLabel : t.books.votesLabel}
                      </span>
                      {showDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeletePoll(poll.id)}
                          disabled={deletingPollId === poll.id}
                          className="w-fit text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                          {t.books.deleteBook}
                        </button>
                      )}
                    </div>
                  </div>
                  {pollDeleteError[poll.id] && (
                    <p className="text-xs font-medium text-red-700">
                      {pollDeleteError[poll.id]}
                    </p>
                  )}
                  <div className="space-y-2">
                    {poll.options.map((opt) => {
                      const pct =
                        totalVotes > 0
                          ? Math.round((opt.voteCount / totalVotes) * 100)
                          : 0;
                      const isSelected = poll.userVoteOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={votingPollId === poll.id}
                          onClick={() => handleVote(poll.id, opt.id)}
                          className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? "border-[#0b57d0] bg-[#e8f0fe]/60 font-semibold text-[#0b57d0]"
                              : "border-slate-200 bg-white text-[#1f1f1f] hover:border-[#0b57d0]/50"
                          }`}
                        >
                          <div
                            className={`absolute inset-y-0 left-0 transition-all ${
                              isSelected ? "bg-[#0b57d0]/15" : "bg-slate-100"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative flex items-center justify-between gap-2">
                            <span>{opt.label}</span>
                            <span className="shrink-0 text-[11px] font-medium text-[#444746]">
                              {pct}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
