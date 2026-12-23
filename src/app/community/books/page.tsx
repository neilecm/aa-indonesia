"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { compressAndUploadMedia } from "@/lib/client-media-compress";
import { BookOpen, Search } from "@/components/Icons";
import { MediaAttachmentFields } from "@/components/MediaAttachmentFields";
import { MediaRenderer } from "@/components/MediaRenderer";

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

const CUSTOM_CATEGORY_VALUE = "__custom__";

export default function BookshelfPage() {
  const router = useRouter();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [categories, setCategories] = useState<BookCategoryItem[]>([]);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [categorySelect, setCategorySelect] = useState("A.A. Core Literature");
  const [customCategory, setCustomCategory] = useState("");
  const [reflection, setReflection] = useState("");
  const [rating, setRating] = useState(5);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [statusText, setStatusText] = useState("");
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
    };
    setBooks(data.books ?? []);
    if (data.categories) setCategories(data.categories);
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
    setError("");
    setStatusText("");

    const chosenCategory =
      categorySelect === CUSTOM_CATEGORY_VALUE ? customCategory.trim() : categorySelect;
    if (!chosenCategory) {
      setError("Please enter a literature category name.");
      return;
    }

    setSubmitting(true);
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
          youtubeUrl: mediaUrl.trim() || undefined,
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
      setStatusText("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form
        onSubmit={shareBook}
        className="h-fit space-y-3 rounded-3xl border border-slate-200/80 bg-white p-6"
      >
        <h1 className="flex items-center gap-2 text-lg font-semibold text-[#1f1f1f]">
          <BookOpen strokeWidth={1.75} className="h-4 w-4 text-[#0b57d0]" />
          <span>Share Literature & Books</span>
        </h1>
        <p className="text-xs text-[#444746]">
          Pick an existing category or add any new type of literature — it saves to our shared
          catalog for everyone.
        </p>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Book title"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          required
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="Author"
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
            <option value={CUSTOM_CATEGORY_VALUE}>+ Add New Literature Type...</option>
          </select>

          {categorySelect === CUSTOM_CATEGORY_VALUE && (
            <input
              required
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="New type (e.g. Psychology, Podcast, Stoicism)"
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
          placeholder="How has this book helped your recovery?"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />

        <MediaAttachmentFields
          file={mediaFile}
          onFileChange={setMediaFile}
          url={mediaUrl}
          onUrlChange={setMediaUrl}
          statusText={statusText}
          errorText={error}
          uploadLabel="Book Cover / Video Review"
          urlPlaceholder="Or paste Cover Image / YouTube URL"
          testIdPrefix="book-media"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-[#3b6ea5] py-2.5 text-xs font-semibold text-white transition hover:bg-blue-900 disabled:opacity-50"
        >
          {submitting ? "Compressing & Sharing..." : "Add to Shared Bookshelf"}
        </button>
      </form>

      {/* Dynamic Marketplace Catalog View */}
      <div className="space-y-4 lg:col-span-2">
        <div className="space-y-3 rounded-3xl border border-blue-200/80 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#1f1f1f]">
              Literature Catalog ({filteredBooks.length})
            </h2>
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search
                strokeWidth={1.75}
                className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400"
              />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books, authors, genres..."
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
              All ({books.length})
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
            No literature matches this category yet. Be the first to add one on the left!
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredBooks.map((b) => (
              <article
                key={b.id}
                className="flex flex-col justify-between rounded-3xl border border-blue-200/80 bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedFilter(b.category)}
                      className="rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-[11px] font-semibold text-[#3b6ea5] hover:bg-blue-100"
                    >
                      {b.category}
                    </button>
                    <span className="text-xs font-bold text-amber-500">
                      {"★".repeat(b.rating)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-[#1f1f1f]">{b.title}</h3>
                  <p className="text-xs text-slate-500">
                    by {b.authorName} • Shared by <strong>{b.user.displayName}</strong>
                  </p>
                  <p className="mt-2.5 text-sm text-[#444746]">{b.reflection}</p>
                  <MediaRenderer
                    imageUrl={b.imageUrl}
                    videoUrl={b.videoUrl}
                    youtubeUrl={b.youtubeUrl}
                    alt={b.title}
                    compact
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
