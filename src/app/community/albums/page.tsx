"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { compressAndUploadMedia, formatBytes } from "@/lib/client-media-compress";
import { getSafeVideoEmbedUrl } from "@/lib/youtube";
import { Film, ShieldCheck, Trash2, Upload } from "@/components/Icons";
import { MapPinPicker } from "@/components/MapPinPicker";
import { MemberTagPicker } from "@/components/MemberTagPicker";
import { TagApprovalsClient, type PendingTagItem } from "@/components/TagApprovalsClient";
import { useLanguage } from "@/components/LanguageProvider";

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
  title: string | null;
  caption: string | null;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  visibility?: "PRIVATE_OWNER" | "PENDING_FOR_YOU" | "SHARED_ALL" | "SHARED_FELLOWSHIP";
  pendingApproval?: boolean;
  rejectedByTag?: boolean;
  tags?: PhotoTagView[];
}

interface AlbumItem {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  canDelete?: boolean;
  user: { id: string; displayName: string };
  photos: PhotoItem[];
}

const CREATE_NEW_ALBUM = "__new__";

export default function AlbumsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [sharedAlbums, setSharedAlbums] = useState<AlbumItem[]>([]);
  const [pendingTags, setPendingTags] = useState<PendingTagItem[]>([]);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(CREATE_NEW_ALBUM);
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [newAlbumDescription, setNewAlbumDescription] = useState("");
  const [newAlbumIsPublic, setNewAlbumIsPublic] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [youtubeUrlsText, setYoutubeUrlsText] = useState("");
  const [itemTitle, setItemTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);

  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const [editingItem, setEditingItem] = useState<PhotoItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editLocationName, setEditLocationName] = useState("");
  const [editLat, setEditLat] = useState("");
  const [editLng, setEditLng] = useState("");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [editingAlbum, setEditingAlbum] = useState<AlbumItem | null>(null);
  const [editAlbumTitle, setEditAlbumTitle] = useState("");
  const [editAlbumDescription, setEditAlbumDescription] = useState("");
  const [editAlbumIsPublic, setEditAlbumIsPublic] = useState(false);
  const [editAlbumError, setEditAlbumError] = useState("");
  const [savingAlbumEdit, setSavingAlbumEdit] = useState(false);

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
        title?: string;
        caption?: string;
        taggedUserIds?: string[];
      }[] = [];

      const totalCount = files.length + extraUrls.length;
      const singleItemTitle =
        totalCount === 1 ? itemTitle.trim() || undefined : undefined;

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const uploaded = await compressAndUploadMedia(f, {
          onStage: (stage) =>
            setStatusText(`File ${i + 1} of ${files.length} (${f.name}): ${stage}`),
        });
        uploadedItems.push({
          imageUrl: uploaded.kind === "image" ? uploaded.url : undefined,
          videoUrl: uploaded.kind === "video" ? uploaded.url : undefined,
          title: singleItemTitle ?? (itemTitle.trim() || undefined),
          caption: caption.trim() || undefined,
          taggedUserIds,
        });
      }

      for (const u of extraUrls) {
        uploadedItems.push({
          youtubeUrl: u,
          title: singleItemTitle ?? (itemTitle.trim() || undefined),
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
                isPublic: newAlbumIsPublic,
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
      setNewAlbumIsPublic(false);
      setFiles([]);
      setYoutubeUrlsText("");
      setItemTitle("");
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

  function openEditModal(photo: PhotoItem) {
    setEditingItem(photo);
    setEditTitle(photo.title ?? "");
    setEditCaption(photo.caption ?? "");
    setEditLocationName(photo.locationName ?? "");
    setEditLat(photo.latitude != null ? String(photo.latitude) : "");
    setEditLng(photo.longitude != null ? String(photo.longitude) : "");
    setEditError("");
  }

  function closeEditModal() {
    if (savingEdit) return;
    setEditingItem(null);
    setEditError("");
  }

  async function savePhotoEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingItem) return;

    setEditError("");
    setSavingEdit(true);
    try {
      const latTrim = editLat.trim();
      const lngTrim = editLng.trim();
      const res = await fetch(`/api/community/albums/items/${editingItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim() || null,
          caption: editCaption.trim() || null,
          locationName: editLocationName.trim() || null,
          latitude: latTrim ? Number(latTrim) : null,
          longitude: lngTrim ? Number(lngTrim) : null,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        item?: {
          id: string;
          title: string | null;
          caption: string | null;
          locationName: string | null;
          latitude: number | null;
          longitude: number | null;
        };
      };
      if (!res.ok || !data.item) {
        setEditError(data.error || t.albums.saveError);
        return;
      }

      const updated = data.item;
      const patchList = (list: AlbumItem[]) =>
        list.map((alb) => ({
          ...alb,
          photos: alb.photos.map((p) =>
            p.id === updated.id
              ? {
                  ...p,
                  title: updated.title,
                  caption: updated.caption,
                  locationName: updated.locationName,
                  latitude: updated.latitude,
                  longitude: updated.longitude,
                }
              : p
          ),
        }));

      setAlbums(patchList);
      setSharedAlbums(patchList);
      setEditingItem(null);
    } catch {
      setEditError(t.albums.saveError);
    } finally {
      setSavingEdit(false);
    }
  }

  function openEditAlbumModal(album: AlbumItem) {
    setEditingAlbum(album);
    setEditAlbumTitle(album.title);
    setEditAlbumDescription(album.description ?? "");
    setEditAlbumIsPublic(album.isPublic);
    setEditAlbumError("");
  }

  function closeEditAlbumModal() {
    if (savingAlbumEdit) return;
    setEditingAlbum(null);
    setEditAlbumError("");
  }

  async function saveAlbumEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAlbum) return;

    const trimmedTitle = editAlbumTitle.trim();
    if (!trimmedTitle) {
      setEditAlbumError("Album title cannot be empty.");
      return;
    }

    setEditAlbumError("");
    setSavingAlbumEdit(true);
    try {
      const res = await fetch(`/api/community/albums/${editingAlbum.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: editAlbumDescription.trim() || null,
          isPublic: editAlbumIsPublic,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        album?: {
          id: string;
          title: string;
          description: string | null;
          isPublic: boolean;
        };
      };
      if (!res.ok || !data.album) {
        setEditAlbumError(data.error || t.albums.saveAlbumError);
        return;
      }

      const updated = data.album;
      const updatedAlbum: AlbumItem = {
        ...editingAlbum,
        title: updated.title,
        description: updated.description,
        isPublic: updated.isPublic,
        photos: editingAlbum.photos.map((p) => {
          const hasTags = (p.tags?.length ?? 0) > 0;
          if (!hasTags) {
            return {
              ...p,
              visibility: updated.isPublic
                ? "SHARED_FELLOWSHIP"
                : "PRIVATE_OWNER",
            };
          }
          return p;
        }),
      };

      setAlbums((prev) =>
        prev.map((alb) => (alb.id === updated.id ? updatedAlbum : alb))
      );
      setSharedAlbums((prev) => {
        const filtered = prev.filter((alb) => alb.id !== updated.id);
        const shareablePhotos = updatedAlbum.photos.filter((p) => {
          const hasTags = (p.tags?.length ?? 0) > 0;
          if (!hasTags) return updated.isPublic;
          return p.visibility === "SHARED_ALL";
        });
        if (shareablePhotos.length > 0) {
          return [{ ...updatedAlbum, photos: shareablePhotos }, ...filtered];
        }
        return filtered;
      });
      setEditingAlbum(null);
      await load();
    } catch {
      setEditAlbumError(t.albums.saveAlbumError);
    } finally {
      setSavingAlbumEdit(false);
    }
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
          <h1 className="flex items-center gap-2 text-base font-semibold text-[#1f1f1f]">
            <Film strokeWidth={1.75} className="h-4 w-4 text-[#0b57d0]" />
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
                className="w-full rounded-xl border border-[#0b57d0] bg-[#f0f4f9]/60 px-3 py-2 text-sm"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#444746]">
                {t.albums.titleOptional}
              </label>
              <input
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder={t.albums.titlePlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>

        {selectedAlbumId === CREATE_NEW_ALBUM ? (
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-3">
              <input
                value={newAlbumDescription}
                onChange={(e) => setNewAlbumDescription(e.target.value)}
                placeholder={t.albums.albumDescriptionPlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder={t.albums.titlePlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Optional caption for uploaded items"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#444746]">
                {t.albums.visibilityLabel}:
              </span>
              <button
                type="button"
                onClick={() => setNewAlbumIsPublic(false)}
                aria-pressed={!newAlbumIsPublic}
                className={`w-fit rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  !newAlbumIsPublic
                    ? "border-[#0b57d0] bg-[#e8f0fe] text-[#0b57d0]"
                    : "border-slate-200 bg-white text-[#444746] hover:bg-slate-50"
                }`}
              >
                {t.albums.privateOption}
              </button>
              <button
                type="button"
                onClick={() => setNewAlbumIsPublic(true)}
                aria-pressed={newAlbumIsPublic}
                className={`w-fit rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  newAlbumIsPublic
                    ? "border-[#0b57d0] bg-[#e8f0fe] text-[#0b57d0]"
                    : "border-slate-200 bg-white text-[#444746] hover:bg-slate-50"
                }`}
              >
                {t.albums.fellowshipOption}
              </button>
            </div>
          </div>
        ) : (
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Caption for uploaded images/videos (optional)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        )}

        <div className="space-y-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#0b57d0]/30 bg-[#f0f4f9]/70 px-4 py-5 text-xs font-medium text-[#0b57d0] transition hover:border-[#0b57d0] hover:bg-[#e8f0fe]/60">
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

        {statusText && <p className="text-xs font-medium text-[#0b57d0]">{statusText}</p>}
        {error && <p className="text-xs font-semibold text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex w-fit items-center rounded-xl bg-[#0b57d0] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50"
        >
          {uploading
            ? "Compressing, Encrypting & Uploading..."
            : selectedAlbumId === CREATE_NEW_ALBUM
              ? `Create Album & Upload ${files.length > 0 ? `${files.length} File(s)` : "Media"}`
              : `Upload ${files.length > 0 ? `${files.length} File(s)` : "Media"} to Album`}
        </button>
      </form>

      {/* My Albums */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#1f1f1f]">
          My Albums ({albums.length})
        </h2>
        {albums.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-xs text-[#444746]">
            You haven&apos;t created a personal album yet. Choose your own album name above and
            upload images or videos — only you can see them unless you share the album with the
            fellowship or tag another member and they approve.
          </div>
        ) : (
          albums.map((a) => (
            <AlbumSectionCard
              key={a.id}
              album={a}
              isOwner
              labels={t.albums}
              onEditAlbum={openEditAlbumModal}
              onEditPhoto={openEditModal}
              onDeleteAlbum={deleteAlbum}
              onDeletePhoto={deletePhoto}
            />
          ))
        )}
      </div>

      {/* Shared Fellowship Media */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#1f1f1f]">
          Shared Fellowship Photos &amp; Videos ({sharedAlbums.length})
        </h2>
        {sharedAlbums.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-xs text-[#444746]">
            No shared group photos or videos yet. Share an album with the fellowship or tag
            members (once approved, items appear here for all enrolled members).
          </div>
        ) : (
          sharedAlbums.map((a) => (
            <AlbumSectionCard
              key={`shared-${a.id}`}
              album={a}
              isOwner={false}
              labels={t.albums}
              onEditAlbum={openEditAlbumModal}
              onEditPhoto={openEditModal}
              onDeleteAlbum={deleteAlbum}
              onDeletePhoto={deletePhoto}
            />
          ))
        )}
      </div>

      {/* Edit Photo / Video Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.albums.editModalTitle}
        >
          <form
            onSubmit={savePhotoEdit}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1f1f1f]">
                {t.albums.editModalTitle}
              </h2>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                className="rounded-lg px-2 py-1 text-xs font-medium text-[#444746] hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#1f1f1f]">
                {t.albums.titleOptional}
              </label>
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder={t.albums.titlePlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#1f1f1f] focus:border-[#0b57d0] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#1f1f1f]">
                {t.albums.captionOptional}
              </label>
              <textarea
                rows={3}
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                placeholder={t.albums.captionPlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#1f1f1f] focus:border-[#0b57d0] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[#1f1f1f]">
                  {t.albums.locationOnMap}
                </label>
                {(editLocationName.trim() || editLat.trim() || editLng.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditLocationName("");
                      setEditLat("");
                      setEditLng("");
                    }}
                    className="w-fit text-xs font-medium text-[#0b57d0] hover:underline"
                  >
                    {t.albums.clearLocation}
                  </button>
                )}
              </div>
              <input
                value={editLocationName}
                onChange={(e) => setEditLocationName(e.target.value)}
                placeholder={t.albums.locationNamePlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#1f1f1f] focus:border-[#0b57d0] focus:outline-none"
              />
              <MapPinPicker
                lat={editLat}
                lng={editLng}
                onChange={(nextLat, nextLng) => {
                  setEditLat(nextLat);
                  setEditLng(nextLng);
                }}
                onLocationNameSelect={(name) => {
                  setEditLocationName((prev) => prev.trim() || name);
                }}
                label={t.albums.locationOnMap}
              />
            </div>

            {editError && (
              <p className="text-xs font-medium text-red-700">{editError}</p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#444746] hover:bg-slate-50"
              >
                {t.albums.cancel}
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="w-fit rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
              >
                {savingEdit ? t.albums.savingChanges : t.albums.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Edit Album Modal */}
      {editingAlbum && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.albums.editAlbumModalTitle}
        >
          <form
            onSubmit={saveAlbumEdit}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1f1f1f]">
                {t.albums.editAlbumModalTitle}
              </h2>
              <button
                type="button"
                onClick={closeEditAlbumModal}
                disabled={savingAlbumEdit}
                className="rounded-lg px-2 py-1 text-xs font-medium text-[#444746] hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#1f1f1f]">
                {t.albums.albumTitleLabel} *
              </label>
              <input
                required
                value={editAlbumTitle}
                onChange={(e) => setEditAlbumTitle(e.target.value)}
                placeholder={t.albums.albumTitlePlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#1f1f1f] focus:border-[#0b57d0] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#1f1f1f]">
                {t.albums.albumDescriptionOptional}
              </label>
              <textarea
                rows={2}
                value={editAlbumDescription}
                onChange={(e) => setEditAlbumDescription(e.target.value)}
                placeholder={t.albums.albumDescriptionPlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#1f1f1f] focus:border-[#0b57d0] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#1f1f1f]">
                {t.albums.visibilityLabel}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setEditAlbumIsPublic(false)}
                  aria-pressed={!editAlbumIsPublic}
                  className={`w-fit rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    !editAlbumIsPublic
                      ? "border-[#0b57d0] bg-[#e8f0fe] text-[#0b57d0]"
                      : "border-slate-200 bg-white text-[#444746] hover:bg-slate-50"
                  }`}
                >
                  {t.albums.privateOption}
                </button>
                <button
                  type="button"
                  onClick={() => setEditAlbumIsPublic(true)}
                  aria-pressed={editAlbumIsPublic}
                  className={`w-fit rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    editAlbumIsPublic
                      ? "border-[#0b57d0] bg-[#e8f0fe] text-[#0b57d0]"
                      : "border-slate-200 bg-white text-[#444746] hover:bg-slate-50"
                  }`}
                >
                  {t.albums.fellowshipOption}
                </button>
              </div>
            </div>

            {editAlbumError && (
              <p className="text-xs font-medium text-red-700">{editAlbumError}</p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeEditAlbumModal}
                disabled={savingAlbumEdit}
                className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#444746] hover:bg-slate-50"
              >
                {t.albums.cancel}
              </button>
              <button
                type="submit"
                disabled={savingAlbumEdit}
                className="w-fit rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
              >
                {savingAlbumEdit ? t.albums.savingChanges : t.albums.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function AlbumSectionCard({
  album: a,
  isOwner,
  labels,
  onEditAlbum,
  onEditPhoto,
  onDeleteAlbum,
  onDeletePhoto,
}: {
  album: AlbumItem;
  isOwner: boolean;
  labels: {
    edit: string;
    removeItem: string;
    editAlbum: string;
    privateBadge: string;
    fellowshipBadge: string;
    itemPrivate: string;
    itemSharedFellowship: string;
  };
  onEditAlbum: (album: AlbumItem) => void;
  onEditPhoto: (photo: PhotoItem) => void;
  onDeleteAlbum: (albumId: string, title: string) => void;
  onDeletePhoto: (albumId: string, photoId: string) => void;
}) {
  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[#1f1f1f]">{a.title}</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                a.isPublic
                  ? "bg-[#e8f0fe] text-[#0b57d0]"
                  : "bg-slate-100 text-[#444746]"
              }`}
            >
              {a.isPublic ? labels.fellowshipBadge : labels.privateBadge}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#444746]">
            by {a.user.displayName} {a.description ? `— ${a.description}` : ""}
          </p>
        </div>
        {a.canDelete && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onEditAlbum(a)}
              className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#0b57d0] hover:border-[#0b57d0]"
            >
              {labels.editAlbum}
            </button>
            <button
              type="button"
              onClick={() => onDeleteAlbum(a.id, a.title)}
              className="inline-flex w-fit items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" />
              <span>Delete Album</span>
            </button>
          </div>
        )}
      </div>

      {a.photos.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">No items in this album yet.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {a.photos.map((p) => {
            const embed = getSafeVideoEmbedUrl(p.youtubeUrl);
            const hasCoords = p.latitude != null && p.longitude != null;
            const locationLabel =
              p.locationName ||
              (hasCoords
                ? `${p.latitude!.toFixed(4)}, ${p.longitude!.toFixed(4)}`
                : null);

            return (
              <div key={p.id} className="overflow-hidden rounded-2xl border border-slate-200">
                {p.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imageUrl}
                    alt={p.title || p.caption || "Community photo"}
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
                      title={p.title || p.caption || "Video"}
                      className="h-full w-full border-0"
                      allowFullScreen
                    />
                  </div>
                )}
                <div className="space-y-1.5 p-3">
                  {p.title && (
                    <h4 className="text-sm font-semibold text-[#1f1f1f]">{p.title}</h4>
                  )}
                  {p.caption && <p className="text-xs text-[#444746]">{p.caption}</p>}

                  {locationLabel && (
                    <div className="pt-0.5">
                      {hasCoords ? (
                        <a
                          href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0b57d0] hover:underline"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10Z"
                            />
                            <circle cx="12" cy="11" r="2.2" />
                          </svg>
                          <span>{locationLabel}</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#444746]">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10Z"
                            />
                            <circle cx="12" cy="11" r="2.2" />
                          </svg>
                          <span>{locationLabel}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {isOwner && p.visibility === "PRIVATE_OWNER" && !p.pendingApproval && !p.rejectedByTag && (
                    <p className="rounded-lg bg-[#f0f4f9] px-2 py-1 text-[11px] font-medium text-[#444746]">
                      {labels.itemPrivate}
                    </p>
                  )}
                  {(p.visibility === "SHARED_FELLOWSHIP" ||
                    (a.isPublic &&
                      p.visibility !== "SHARED_ALL" &&
                      !p.pendingApproval &&
                      !p.rejectedByTag)) && (
                    <p className="rounded-lg bg-[#e8f0fe] px-2 py-1 text-[11px] font-medium text-[#0b57d0]">
                      {labels.itemSharedFellowship}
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
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onEditPhoto(p)}
                        className="w-fit text-[11px] font-medium text-[#0b57d0] hover:underline"
                      >
                        {labels.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePhoto(a.id, p.id)}
                        className="w-fit text-[11px] font-medium text-red-600 hover:underline"
                      >
                        {labels.removeItem}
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
