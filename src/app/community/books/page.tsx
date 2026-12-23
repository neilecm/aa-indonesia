"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Search } from "@/components/Icons";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "@/components/MediaAttachmentFields";
import { MediaRenderer } from "@/components/MediaRenderer";
import { useLanguage } from "@/components/LanguageProvider";

interface BookItem {
  id: string;
  title: string;
  authorName: string;
  category: string;
  reflection: string;
  rating: number;
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  createdAt: string;
  user: { id: string; displayName: string };
}

interface BookCategoryItem {
  id: string;
  slug: string;
  name: string;
  count: number;
}

interface ViewerInfo {
  id: string;
  role: string;
}

const CUSTOM_CATEGORY_VALUE = "__custom__";

export default function BookshelfPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [categories, setCategories] = useState<BookCategoryItem[]>([]);
  const [viewer, setViewer] = useState<ViewerInfo | null>(null);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [categorySelect, setCategorySelect] = useState("A.A. Core Literature");
  const [customCategory, setCustomCategory] = useState("");
  const [reflection, setReflection] = useState("");
  const [rating, setRating] = useState(5);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const res = await fetch("/api/community/books");
    if (res.status === 401) {
      router.push("/community/login");
      return;
    }
    const data = (await res.json()) as {
      books?: BookItem[];
      categories?: BookCategoryItem[];
      viewer?: ViewerInfo;
    };
    setBooks(data.books ?? []);
    if (data.categories) setCategories(data.categories);
    if (data.viewer) setViewer(data.viewer);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((b) => {
      if (selectedFilter !== "all" && b.category.toLowerCase() !== selectedFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.authorName.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.reflection.toLowerCase().includes(q)
      );
    });
  }, [books, selectedFilter, searchQuery]);

  async function shareBook(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia) return;
    setError("");

    const chosenCategory =
      categorySelect === CUSTOM_CATEGORY_VALUE ? customCategory.trim() : categorySelect;
    if (!chosenCategory) {
      setError("Please enter a literature category name.");
      return;
    }

    setSubmitting(true);
    try {
      const imageUrl =
        uploadedMedia?.kind === "image" ? uploadedMedia.url : undefined;
      const videoUrl =
        uploadedMedia?.kind === "video" ? uploadedMedia.url : undefined;

      const res = await fetch("/api/community/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          authorName,
          category: chosenCategory,
          reflection,
          rating,
          imageUrl,
          videoUrl,
          youtubeUrl: uploadedMedia ? undefined : mediaUrl.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        book?: { category: string };
        categories?: BookCategoryItem[];
      };
      if (!res.ok) {
        setError(data.error || "Failed to share book.");
        return;
      }

      if (data.categories) setCategories(data.categories);
      if (data.book?.category) setCategorySelect(data.book.category);

      setTitle("");
      setAuthorName("");
      setCustomCategory("");
      setReflection("");
      setMediaFile(null);
      setMediaUrl("");
      setUploadedMedia(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to share book.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteBook(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/community/books/${id}`, { method: "DELETE" });
      if (res.ok) {
        await load();
      }
    } finally {
      setDeletingId(null);
    }
  }

  const canDeleteBook = (b: BookItem) =>
    Boolean(
      viewer &&
        (b.user.id === viewer.id ||
          viewer.role === "ADMIN" ||
          viewer.role === "SECRETARY")
    );

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form
        onSubmit={shareBook}
        className="h-fit space-y-3 rounded-3xl border border-slate-200/80 bg-white p-6"
      >
        <h1 className="flex items-center gap-2 text-lg font-semibold text-[#1f1f1f]">
          <BookOpen strokeWidth={1.75} className="h-4 w-4 text-[#0b57d0]" />
          <span>{t.books.title}</span>
        </h1>
        <p className="text-xs text-[#444746]">{t.books.subtitle}</p>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.books.titlePlaceholder}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          required
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder={t.books.authorPlaceholder}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />

        <div className="space-y-2">
          <select
            aria-label="Literature Category"
            value={categorySelect}
            onChange={(e) => setCategorySelect(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            {categories.length === 0 ? (
              <option value="A.A. Core Literature">A.A. Core Literature</option>
            ) : (
              categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))
            )}
            <option value={CUSTOM_CATEGORY_VALUE}>{t.books.addNewType}</option>
          </select>

          {categorySelect === CUSTOM_CATEGORY_VALUE && (
            <input
              required
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder={t.books.newTypePlaceholder}
              className="w-full rounded-xl border border-[#3b6ea5] bg-[#f0f4f9] px-3 py-2 text-sm"
            />
          )}
        </div>

        <select
          aria-label="Rating"
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={r}>
              {"★".repeat(r)} ({r}/5)
            </option>
          ))}
        </select>

        <textarea
          required
          rows={3}
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          placeholder={t.books.reflectionPlaceholder}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />

        <MediaAttachmentFields
          file={mediaFile}
          onFileChange={setMediaFile}
          url={mediaUrl}
          onUrlChange={setMediaUrl}
          errorText={error}
          uploadLabel={t.books.uploadLabel}
          uploadedMedia={uploadedMedia}
          onUploadedChange={setUploadedMedia}
          onUploadingChange={setIsUploadingMedia}
          testIdPrefix="book-media"
          stacked
        />

        <button
          type="submit"
          disabled={submitting || isUploadingMedia}
          className="w-full rounded-full bg-[#3b6ea5] py-2.5 text-xs font-semibold text-white transition hover:bg-blue-900 disabled:opacity-50"
        >
          {isUploadingMedia
            ? t.media.uploadingMedia
            : submitting
              ? t.books.submitting
              : t.books.submit}
        </button>
      </form>

      {/* Dynamic Marketplace Catalog View */}
      <div className="space-y-4 lg:col-span-2">
        <div className="space-y-3 rounded-3xl border border-blue-200/80 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#1f1f1f]">
              {t.books.catalogTitle} ({filteredBooks.length})
            </h2>
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search
                strokeWidth={1.75}
                className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400"
              />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.books.searchPlaceholder}
                className="w-full rounded-full border border-slate-200 bg-[#f0f4f9] py-1.5 pr-3 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedFilter("all")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedFilter === "all"
                  ? "bg-[#3b6ea5] text-white"
                  : "bg-[#f0f4f9] text-[#444746] hover:bg-[#e8f0fe]"
              }`}
            >
              {t.books.allFilter} ({books.length})
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedFilter(c.name)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedFilter.toLowerCase() === c.name.toLowerCase()
                    ? "bg-[#3b6ea5] text-white"
                    : "bg-[#f0f4f9] text-[#444746] hover:bg-[#e8f0fe]"
                }`}
              >
                {c.name} ({c.count})
              </button>
            ))}
          </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-xs text-[#444746]">
            {t.books.emptyCatalog}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredBooks.map((b) => (
              <article
                key={b.id}
                className="flex flex-col justify-between rounded-3xl border border-blue-200/80 bg-white p-5 transition hover:border-[#0b57d0]/40 hover:bg-[#f0f4f9]/40"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFilter(b.category);
                      }}
                      className="rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-[11px] font-semibold text-[#3b6ea5] hover:bg-blue-100"
                    >
                      {b.category}
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-500">
                        {"★".repeat(b.rating)}
                      </span>
                      {canDeleteBook(b) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteBook(b.id);
                          }}
                          disabled={deletingId === b.id}
                          className="w-fit text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                          {t.books.deleteBook}
                        </button>
                      )}
                    </div>
                  </div>
                  <Link href={`/community/books/${b.id}`} className="block">
                    <h3 className="mt-2 text-base font-semibold text-[#1f1f1f] hover:text-[#0b57d0]">
                      {b.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {t.books.byAuthor} {b.authorName} • {t.books.sharedBy}{" "}
                      <strong>{b.user.displayName}</strong>
                    </p>
                    <p className="mt-2.5 text-sm text-[#444746]">{b.reflection}</p>
                    <MediaRenderer
                      imageUrl={b.imageUrl}
                      videoUrl={b.videoUrl}
                      youtubeUrl={b.youtubeUrl}
                      alt={b.title}
                      compact
                    />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
