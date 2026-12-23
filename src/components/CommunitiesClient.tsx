"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { KademliaNodeStatus } from "@/lib/kademlia";
import { CommunityGlyph, Server, Trash2 } from "./Icons";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "./MediaAttachmentFields";
import { MediaRenderer } from "./MediaRenderer";
import { useLanguage } from "./LanguageProvider";

export function CommunitiesClient({
  communities,
  kademliaNodes = [],
}: {
  communities: {
    id: string;
    slug: string;
    name: string;
    description: string;
    category: string;
    imageUrl?: string | null;
    videoUrl?: string | null;
    youtubeUrl?: string | null;
    joined: boolean;
    canDelete: boolean;
    memberCount: number;
    topicCount: number;
    pollCount: number;
  }[];
  kademliaNodes?: KademliaNodeStatus[];
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Fellowship");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const onlineNodes = kademliaNodes.filter((n) => n.online);
  const totalChunks = onlineNodes.reduce((sum, n) => sum + (n.storedKeys ?? 0), 0);

  async function toggleJoin(id: string) {
    await fetch(`/api/community/groups/${id}/join`, { method: "POST" });
    router.refresh();
  }

  async function deleteCommunity(id: string, title: string) {
    if (!window.confirm(`Delete community "${title}" and all its topics and polls?`)) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/community/groups/${id}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        alert(data.error || "Unable to delete community.");
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function createCommunity(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia) return;
    setCreateError("");
    setCreating(true);
    try {
      const imageUrl =
        uploadedMedia?.kind === "image" ? uploadedMedia.url : undefined;
      const videoUrl =
        uploadedMedia?.kind === "video" ? uploadedMedia.url : undefined;

      const res = await fetch("/api/community/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          category,
          imageUrl,
          videoUrl,
          youtubeUrl: uploadedMedia ? undefined : coverUrl.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setCreateError(data.error || "Failed to create community.");
        return;
      }
      setName("");
      setDescription("");
      setCoverFile(null);
      setCoverUrl("");
      setUploadedMedia(null);
      router.refresh();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed to create community.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      {kademliaNodes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200/80 bg-white/90 px-4 py-3 text-xs text-[#444746]">
          <div className="flex items-center gap-2">
            <Server strokeWidth={1.75} className="h-4 w-4 text-[#3b6ea5]" />
            <span>
              <strong className="text-[#1f1f1f]">C++20 Kademlia DHT:</strong>{" "}
              {onlineNodes.length > 0
                ? `${onlineNodes.length}/${kademliaNodes.length} nodes online • ${totalChunks} replicated chunks/records`
                : "Local mirror active (start C++ Kademlia nodes on ports 7101–7103 for P2P replication)"}
            </span>
          </div>
          {onlineNodes.length > 0 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              Decentralized Sync Active
            </span>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {communities.map((c) => (
          <div
            key={c.id}
            className="flex flex-col justify-between rounded-3xl border border-blue-200/80 bg-white p-6 transition hover:border-[#3b6ea5]/50"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/community/groups/${c.id}`}
                  className="inline-flex items-center gap-2 text-base font-semibold text-[#1f1f1f] hover:text-[#3b6ea5]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f0fe]">
                    <CommunityGlyph slug={c.slug} className="h-4 w-4 text-[#3b6ea5]" />
                  </span>
                  <span>{c.name}</span>
                </Link>
                <span className="rounded-full bg-[#f0f4f9] px-2.5 py-0.5 text-[11px] font-medium text-[#444746]">
                  {c.category}
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#444746]">{c.description}</p>
              <MediaRenderer
                imageUrl={c.imageUrl}
                videoUrl={c.videoUrl}
                youtubeUrl={c.youtubeUrl}
                alt={`${c.name} cover`}
                compact
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="text-[#444746]">
                {c.memberCount} members • {c.topicCount} topics • {c.pollCount} polls
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleJoin(c.id)}
                  className={`rounded-full px-3.5 py-1 font-medium transition ${
                    c.joined ? "bg-[#f0f4f9] text-[#444746]" : "bg-[#3b6ea5] text-white"
                  }`}
                >
                  {c.joined ? "Joined" : "Join"}
                </button>
                <Link
                  href={`/community/groups/${c.id}`}
                  className="rounded-full border border-slate-200 px-3.5 py-1 font-medium text-[#3b6ea5] hover:bg-[#e8f0fe]"
                >
                  Open
                </Link>
                {c.canDelete && (
                  <button
                    type="button"
                    disabled={deletingId === c.id}
                    onClick={() => deleteCommunity(c.id, c.name)}
                    title="Delete Community"
                    className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" />
                    <span>{deletingId === c.id ? "Deleting..." : "Delete"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={createCommunity}
        className="space-y-3 rounded-3xl border border-blue-200/80 bg-white p-6"
      >
        <h2 className="text-sm font-semibold text-[#3b6ea5]">Start a New Community</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Community Name (e.g. Morning Meditation)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          required
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this community about?"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <MediaAttachmentFields
          file={coverFile}
          onFileChange={setCoverFile}
          url={coverUrl}
          onUrlChange={setCoverUrl}
          errorText={createError}
          uploadLabel="Optional Cover Image / Video"
          uploadedMedia={uploadedMedia}
          onUploadedChange={setUploadedMedia}
          onUploadingChange={setIsUploadingMedia}
          testIdPrefix="community-cover"
        />
        <button
          type="submit"
          disabled={creating || isUploadingMedia}
          className="rounded-full bg-[#d9468f] px-5 py-2 text-xs font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
        >
          {isUploadingMedia
            ? t.media.uploadingMedia
            : creating
              ? "Creating..."
              : "Create Community"}
        </button>
      </form>
    </div>
  );
}
