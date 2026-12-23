"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { compressAndUploadMedia, formatBytes } from "@/lib/client-media-compress";
import { getSafeVideoEmbedUrl } from "@/lib/youtube";
import { Film, ShieldCheck, Trash2, Upload } from "@/components/Icons";
import { MemberTagPicker } from "@/components/MemberTagPicker";
import { TagApprovalsClient, type PendingTagItem } from "@/components/TagApprovalsClient";

interface PhotoTagView {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  taggedUserId: string;
  displayName: string;
}

interface PhotoItem {
  id: string;
  imageUrl: string | null;
  videoUrl: string | null;
  youtubeUrl: string | null;
  caption: string | null;
  visibility?: "PRIVATE_OWNER" | "PENDING_FOR_YOU" | "SHARED_ALL";
  pendingApproval?: boolean;
  rejectedByTag?: boolean;
  tags?: PhotoTagView[];
}

interface AlbumItem {
  id: string;
  title: string;
  description: string | null;
  canDelete?: boolean;
  user: { id: string; displayName: string };
  photos: PhotoItem[];
}

const CREATE_NEW_ALBUM = "__new__";

export default function AlbumsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [sharedAlbums, setSharedAlbums] = useState<AlbumItem[]>([]);
  const [pendingTags, setPendingTags] = useState<PendingTagItem[]>([]);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(CREATE_NEW_ALBUM);
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [newAlbumDescription, setNewAlbumDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [youtubeUrlsText, setYoutubeUrlsText] = useState("");
  const [caption, setCaption] = useState("");
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);

  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function load() {
    const res = await fetch("/api/community/albums");
    if (res.status === 401) {
      router.push("/community/login");
      return;
    }
    const data = (await res.json()) as {
      albums?: AlbumItem[];
      sharedAlbums?: AlbumItem[];
      pendingTags?: PendingTagItem[];
    };
    setAlbums(data.albums ?? []);
    setSharedAlbums(data.sharedAlbums ?? []);
    setPendingTags(data.pendingTags ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addSelectedFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    setFiles((prev) => [...prev, ...incoming]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeQueuedFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function uploadBatch(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatusText("");

    const creatingNew = selectedAlbumId === CREATE_NEW_ALBUM;
    if (creatingNew && !newAlbumTitle.trim()) {
      setError("Please enter your own album name.");
      return;
    }

    const extraUrls = youtubeUrlsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (files.length === 0 && extraUrls.length === 0) {
      setError("Select one or more images/videos, or paste at least one media URL.");
      return;
    }

    setUploading(true);
    try {
      const uploadedItems: {
        imageUrl?: string;
        videoUrl?: string;
        youtubeUrl?: string;
        caption?: string;
        taggedUserIds?: string[];
      }[] = [];

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const uploaded = await compressAndUploadMedia(f, {
          onStage: (stage) =>
            setStatusText(`File ${i + 1} of ${files.length} (${f.name}): ${stage}`),
        });
        uploadedItems.push({
          imageUrl: uploaded.kind === "image" ? uploaded.url : undefined,
          videoUrl: uploaded.kind === "video" ? uploaded.url : undefined,
          caption: caption.trim() || undefined,
          taggedUserIds,
        });
      }

      for (const u of extraUrls) {
        uploadedItems.push({
          youtubeUrl: u,
          caption: caption.trim() || undefined,
          taggedUserIds,
        });
      }

      setStatusText("Saving encrypted album & tag permissions...");

      const res = await fetch("/api/community/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(creatingNew
            ? {
                newAlbumTitle: newAlbumTitle.trim(),
                newAlbumDescription: newAlbumDescription.trim() || undefined,
              }
            : { albumId: selectedAlbumId }),
          items: uploadedItems,
          taggedUserIds,
        }),
      });

      const data = (await res.json()) as { error?: string; albumId?: string };
      if (!res.ok) {
        setStatusText("");
        setError(data.error || "Album upload failed.");
        return;
      }

      if (creatingNew && data.albumId) {
        setSelectedAlbumId(data.albumId);
      }
      setNewAlbumTitle("");
      setNewAlbumDescription("");
      setFiles([]);
      setYoutubeUrlsText("");
      setCaption("");
      setTaggedUserIds([]);
      setStatusText("");
      await load();
    } catch (err) {
      setStatusText("");
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function deleteAlbum(albumId: string, title: string) {
    if (!window.confirm(`Delete album "${title}" and all its media?`)) return;
    const res = await fetch(`/api/community/albums/${albumId}`, { method: "DELETE" });
    if (res.ok) {
      if (selectedAlbumId === albumId) setSelectedAlbumId(CREATE_NEW_ALBUM);
      await load();
    }
  }

  async function deletePhoto(albumId: string, photoId: string) {
    if (!window.confirm("Remove this image/video from the album?")) return;
    const res = await fetch(`/api/community/albums/${albumId}?photoId=${photoId}`, {
      method: "DELETE",
    });
    if (res.ok) await load();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <strong>Private Personal Albums &amp; Tag Consent:</strong> Every member has their own
        private albums — un-tagged photos and videos are displayed <strong>only to you</strong>. To
        share a photo or video containing other members with the enrolled group, tag them below;
        it stays private until every tagged member approves. All media is{" "}
        <strong>AES-256-GCM encrypted</strong>.
      </div>

      <TagApprovalsClient pendingTags={pendingTags} onChanged={load} />

      <form
        onSubmit={uploadBatch}
        className="space-y-4 rounded-3xl border border-blue-200/80 bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="flex items-center gap-2 text-base font-semibold text-[#3b6ea5]">
            <Film strokeWidth={1.75} className="h-4 w-4" />
            <span>Create Album &amp; Upload Multiple Images / Videos</span>
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-800">
            <ShieldCheck strokeWidth={1.75} className="h-3.5 w-3.5" />
            <span>AES-256-GCM Encrypted • Members Only</span>
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#444746]">
              Album Destination
            </label>
            <select
              aria-label="Album Destination"
              value={selectedAlbumId}
              onChange={(e) => setSelectedAlbumId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value={CREATE_NEW_ALBUM}>+ Create New Album (Choose Your Own Name)</option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  Add to: {a.title} ({a.photos.length} items)
                </option>
              ))}
            </select>
          </div>

          {selectedAlbumId === CREATE_NEW_ALBUM ? (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#444746]">
                Your Custom Album Name
              </label>
              <input
                required
                value={newAlbumTitle}
                onChange={(e) => setNewAlbumTitle(e.target.value)}
                placeholder="Choose your own album name (e.g. Kemang Coffee Meetup)"
                className="w-full rounded-xl border border-[#3b6ea5] bg-[#f0f4f9]/60 px-3 py-2 text-sm"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#444746]">
                Shared Caption (Optional)
              </label>
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Caption for uploaded images/videos"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>

        {selectedAlbumId === CREATE_NEW_ALBUM && (
          <div className="grid gap-3 md:grid-cols-2">
            <input
              value={newAlbumDescription}
              onChange={(e) => setNewAlbumDescription(e.target.value)}
              placeholder="Optional album description"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Optional caption for uploaded items"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        )}

        <div className="space-y-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#3b6ea5]/40 bg-[#f0f4f9]/70 px-4 py-5 text-xs font-medium text-[#3b6ea5] transition hover:border-[#3b6ea5] hover:bg-[#e8f0fe]/60">
            <Upload strokeWidth={1.75} className="h-4 w-4" />
            <span>
              Click to Select Multiple Images &amp; Videos at Once (JPG, PNG, WebP, GIF, MP4, WebM, MOV)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              data-testid="album-multi-file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
              onChange={(e) => addSelectedFiles(e.target.files)}
              className="hidden"
            />
          </label>

          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-[#1f1f1f]"
                >
                  <span className="max-w-[180px] truncate">{f.name}</span>
                  <span className="text-[11px] text-slate-400">({formatBytes(f.size)})</span>
                  <button
                    type="button"
                    onClick={() => removeQueuedFile(idx)}
                    className="text-red-600 hover:text-red-800"
                    title="Remove file"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <textarea
          rows={2}
          value={youtubeUrlsText}
          onChange={(e) => setYoutubeUrlsText(e.target.value)}
          placeholder="Optional: Paste one or more Image / Video / YouTube URLs (one per line)"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />

        <MemberTagPicker selectedIds={taggedUserIds} onChange={setTaggedUserIds} />

        {statusText && <p className="text-xs font-medium text-[#3b6ea5]">{statusText}</p>}
        {error && <p className="text-xs font-semibold text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={uploading}
          className="rounded-full bg-[#d9468f] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-pink-700 disabled:opacity-50"
        >
          {uploading
            ? "Compressing, Encrypting & Uploading..."
            : selectedAlbumId === CREATE_NEW_ALBUM
              ? `Create Album & Upload ${files.length > 0 ? `${files.length} File(s)` : "Media"}`
              : `Upload ${files.length > 0 ? `${files.length} File(s)` : "Media"} to Album`}
        </button>
      </form>

      {/* My Private Albums */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#1f1f1f]">
          My Private Albums ({albums.length})
        </h2>
        {albums.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-xs text-[#444746]">
            You haven&apos;t created a personal album yet. Choose your own album name above and
            upload images or videos — only you can see them unless you tag another member and they
            approve.
          </div>
        ) : (
          albums.map((a) => (
            <AlbumSectionCard
              key={a.id}
              album={a}
              isOwner
              onDeleteAlbum={deleteAlbum}
              onDeletePhoto={deletePhoto}
            />
          ))
        )}
      </div>

      {/* Tag-Approved Shared Fellowship Media */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#1f1f1f]">
          Shared Fellowship Photos &amp; Videos — Tag Approved ({sharedAlbums.length})
        </h2>
        {sharedAlbums.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-xs text-[#444746]">
            No shared group photos or videos yet. When a member uploads media tagging someone and
            every tagged member approves, it appears here for all enrolled members.
          </div>
        ) : (
          sharedAlbums.map((a) => (
            <AlbumSectionCard
              key={a.id}
              album={a}
              isOwner={false}
              onDeleteAlbum={deleteAlbum}
              onDeletePhoto={deletePhoto}
            />
          ))
        )}
      </div>
    </div>
  );
}

function AlbumSectionCard({
  album: a,
  isOwner,
  onDeleteAlbum,
  onDeletePhoto,
}: {
  album: AlbumItem;
  isOwner: boolean;
  onDeleteAlbum: (albumId: string, title: string) => void;
  onDeletePhoto: (albumId: string, photoId: string) => void;
}) {
  return (
    <section className="rounded-3xl border border-blue-200/80 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#3b6ea5]">{a.title}</h3>
          <p className="text-xs text-slate-500">
            by {a.user.displayName} {a.description ? `— ${a.description}` : ""}
          </p>
        </div>
        {a.canDelete && (
          <button
            type="button"
            onClick={() => onDeleteAlbum(a.id, a.title)}
            className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" />
            <span>Delete Album</span>
          </button>
        )}
      </div>

      {a.photos.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">No items in this album yet.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {a.photos.map((p) => {
            const embed = getSafeVideoEmbedUrl(p.youtubeUrl);
            return (
              <div key={p.id} className="overflow-hidden rounded-2xl border border-slate-200">
                {p.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imageUrl}
                    alt={p.caption || "Community photo"}
                    className="h-48 w-full object-cover"
                  />
                )}
                {p.videoUrl && (
                  <video
                    src={p.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-48 w-full bg-black object-cover"
                  />
                )}
                {embed && (
                  <div className="aspect-video">
                    <iframe
                      src={embed}
                      title={p.caption || "Video"}
                      className="h-full w-full border-0"
                      allowFullScreen
                    />
                  </div>
                )}
                <div className="space-y-1.5 p-3">
                  {p.caption && <p className="text-xs text-[#444746]">{p.caption}</p>}

                  {isOwner && p.visibility === "PRIVATE_OWNER" && !p.pendingApproval && !p.rejectedByTag && (
                    <p className="rounded-lg bg-[#f0f4f9] px-2 py-1 text-[11px] font-medium text-[#3b6ea5]">
                      Private — visible only to you
                    </p>
                  )}
                  {p.visibility === "SHARED_ALL" && (
                    <p className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800">
                      Visible to all enrolled members (tag approved)
                    </p>
                  )}
                  {p.pendingApproval && (
                    <p className="rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800">
                      Awaiting tagged member approval — hidden from others
                    </p>
                  )}
                  {p.rejectedByTag && (
                    <p className="rounded-lg bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">
                      Declined by tagged member — kept private
                    </p>
                  )}

                  {p.tags && p.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.tags.map((t) => (
                        <span
                          key={t.id}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            t.status === "APPROVED"
                              ? "bg-emerald-50 text-emerald-800"
                              : t.status === "REJECTED"
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          @{t.displayName} ({t.status.toLowerCase()})
                        </span>
                      ))}
                    </div>
                  )}

                  {a.canDelete && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onDeletePhoto(a.id, p.id)}
                        className="text-[11px] text-red-600 hover:underline"
                      >
                        Remove item
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
