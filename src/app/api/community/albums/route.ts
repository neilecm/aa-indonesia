import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { kademliaStoreMedia } from "@/lib/kademlia";
import {
  classifyMediaUrl,
  detectUploadedMediaKind,
  MAX_MEDIA_BYTES,
  resolveMediaAttachments,
} from "@/lib/media";
import { compressMedia } from "@/lib/media-compress";
import { canViewerSeeAlbumMedia, createMediaTagsForUpload } from "@/lib/tags";

interface AlbumItemInput {
  imageUrl?: string;
  videoUrl?: string;
  youtubeUrl?: string;
  title?: string;
  caption?: string;
  locationName?: string;
  latitude?: number | null;
  longitude?: number | null;
  taggedUserIds?: string[];
}

export async function GET() {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [rawAlbums, pendingTags] = await Promise.all([
    prisma.photoAlbum.findMany({
      include: {
        user: { select: { id: true, displayName: true } },
        photos: {
          where: { hidden: false },
          include: {
            tags: {
              include: {
                taggedUser: { select: { id: true, displayName: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.mediaTag.findMany({
      where: { taggedUserId: user.id, status: "PENDING" },
      include: {
        taggedBy: { select: { id: true, displayName: true } },
        albumPhoto: {
          select: {
            id: true,
            title: true,
            caption: true,
            imageUrl: true,
            videoUrl: true,
            youtubeUrl: true,
            album: { select: { id: true, title: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Own albums (private to owner by default; tagged items unlock for all once approved; or owner toggles isPublic)
  const myAlbums = rawAlbums
    .filter((album) => album.userId === user.id)
    .map((album) => ({
      id: album.id,
      title: album.title,
      description: album.description,
      isPublic: album.isPublic,
      user: album.user,
      canDelete: true,
      photos: album.photos.map((p) => {
        const hasTags = p.tags.length > 0;
        const allApproved = hasTags && p.tags.every((t) => t.status === "APPROVED");
        const pendingApproval = p.tags.some((t) => t.status === "PENDING");
        const rejectedByTag = p.tags.some((t) => t.status === "REJECTED");
        const visibility = allApproved
          ? "SHARED_ALL"
          : !hasTags && album.isPublic
            ? "SHARED_FELLOWSHIP"
            : "PRIVATE_OWNER";
        return {
          id: p.id,
          imageUrl: p.imageUrl,
          videoUrl: p.videoUrl,
          youtubeUrl: p.youtubeUrl,
          title: p.title,
          caption: p.caption,
          locationName: p.locationName,
          latitude: p.latitude,
          longitude: p.longitude,
          visibility,
          pendingApproval,
          rejectedByTag,
          tags: p.tags.map((t) => ({
            id: t.id,
            status: t.status,
            taggedUserId: t.taggedUserId,
            displayName: t.taggedUser.displayName,
          })),
        };
      }),
    }));

  // Shared photos/videos visible to Fellowship:
  // - Other members' albums where album.isPublic === true (untagged or tag-approved items) or tag-approved/tagged-to-viewer items
  // - Owner's own albums when album.isPublic === true (mirrored under Shared Fellowship Photos & Videos)
  const sharedAlbums = rawAlbums
    .filter((album) => album.userId !== user.id || album.isPublic)
    .map((album) => {
      const visiblePhotos = album.photos
        .filter((p) => {
          const hasTags = p.tags.length > 0;
          if (album.userId === user.id) {
            // Mirror owner's public album items unless awaiting/declined tag approval
            if (!hasTags) return album.isPublic;
            return p.tags.every((t) => t.status === "APPROVED");
          }
          return canViewerSeeAlbumMedia(
            p.tags,
            user.id,
            album.userId,
            album.isPublic
          );
        })
        .map((p) => {
          const hasTags = p.tags.length > 0;
          const allApproved = hasTags && p.tags.every((t) => t.status === "APPROVED");
          const visibility = allApproved
            ? "SHARED_ALL"
            : !hasTags && album.isPublic
              ? "SHARED_FELLOWSHIP"
              : "PENDING_FOR_YOU";
          return {
            id: p.id,
            imageUrl: p.imageUrl,
            videoUrl: p.videoUrl,
            youtubeUrl: p.youtubeUrl,
            title: p.title,
            caption: p.caption,
            locationName: p.locationName,
            latitude: p.latitude,
            longitude: p.longitude,
            visibility,
            pendingApproval: p.tags.some((t) => t.status === "PENDING"),
            rejectedByTag: p.tags.some((t) => t.status === "REJECTED"),
            tags: p.tags.map((t) => ({
              id: t.id,
              status: t.status,
              taggedUserId: t.taggedUserId,
              displayName: t.taggedUser.displayName,
            })),
          };
        });
      return {
        id: album.id,
        title: album.title,
        description: album.description,
        isPublic: album.isPublic,
        user: album.user,
        canDelete:
          album.userId === user.id ||
          user.role === "ADMIN" ||
          user.role === "SECRETARY",
        photos: visiblePhotos,
      };
    })
    .filter((a) => a.photos.length > 0);

  return NextResponse.json({
    albums: myAlbums,
    sharedAlbums,
    pendingTags,
  });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const albumId = String(form.get("albumId") || "");
    const caption = String(form.get("caption") || "").trim() || null;
    const youtubeRaw = String(form.get("youtubeUrl") || "").trim();
    const file = form.get("file") as File | null;

    if (!albumId) {
      return NextResponse.json({ error: "albumId is required." }, { status: 400 });
    }

    const album = await prisma.photoAlbum.findUnique({ where: { id: albumId } });
    if (!album || (album.userId !== user.id && user.role !== "ADMIN" && user.role !== "SECRETARY")) {
      return NextResponse.json({ error: "Album not found or forbidden." }, { status: 403 });
    }

    const classified = classifyMediaUrl(youtubeRaw);
    if (classified.error) {
      return NextResponse.json({ error: classified.error }, { status: 400 });
    }

    let imageUrl = classified.imageUrl;
    let videoUrl = classified.videoUrl;
    const youtubeUrl = classified.youtubeUrl;

    if (file && file.size > 0) {
      if (file.size > MAX_MEDIA_BYTES) {
        return NextResponse.json({ error: "File must be 25MB or smaller." }, { status: 400 });
      }
      const detected = detectUploadedMediaKind(file);
      if (!detected) {
        return NextResponse.json(
          { error: "Supported formats: JPG, PNG, WebP, GIF, MP4, WebM, MOV." },
          { status: 400 }
        );
      }

      const mediaId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      const rawBytes = Buffer.from(await file.arrayBuffer());
      const result = await compressMedia(rawBytes, detected.kind, detected.contentType);
      await kademliaStoreMedia(mediaId, result.contentType, result.bytes);
      if (detected.kind === "video") {
        videoUrl = `/api/media/${mediaId}`;
      } else {
        imageUrl = `/api/media/${mediaId}`;
      }
    }

    if (!imageUrl && !videoUrl && !youtubeUrl) {
      return NextResponse.json(
        { error: "Upload an image/video file or paste an image, video, or YouTube URL." },
        { status: 400 }
      );
    }

    const photo = await prisma.albumPhoto.create({
      data: { albumId, imageUrl, videoUrl, youtubeUrl, caption },
    });

    return NextResponse.json({ photo }, { status: 201 });
  }

  const body = (await req.json()) as {
    albumId?: string;
    newAlbumTitle?: string;
    newAlbumDescription?: string;
    isPublic?: boolean;
    items?: AlbumItemInput[];
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
    caption?: string;
    taggedUserIds?: string[];
    title?: string;
    description?: string;
  };

  // Batch upload (with optional inline custom album creation) or single item upload
  const hasBatch = Array.isArray(body.items) && body.items.length > 0;
  const hasSingleMedia = Boolean(body.imageUrl || body.videoUrl || body.youtubeUrl);

  if (body.albumId || body.newAlbumTitle?.trim() || hasBatch || hasSingleMedia) {
    let targetAlbumId = body.albumId?.trim() || "";

    if (body.newAlbumTitle?.trim()) {
      const createdAlbum = await prisma.photoAlbum.create({
        data: {
          userId: user.id,
          title: body.newAlbumTitle.trim(),
          description: body.newAlbumDescription?.trim() || null,
          isPublic: body.isPublic === true,
        },
      });
      targetAlbumId = createdAlbum.id;
    } else if (targetAlbumId) {
      const existingAlbum = await prisma.photoAlbum.findUnique({ where: { id: targetAlbumId } });
      if (!existingAlbum || (existingAlbum.userId !== user.id && user.role !== "ADMIN" && user.role !== "SECRETARY")) {
        return NextResponse.json({ error: "Album not found or forbidden." }, { status: 403 });
      }
    } else {
      return NextResponse.json(
        { error: "Choose an existing album or enter your own album name." },
        { status: 400 }
      );
    }

    const itemsToInsert: AlbumItemInput[] = hasBatch
      ? body.items!
      : [
          {
            imageUrl: body.imageUrl,
            videoUrl: body.videoUrl,
            youtubeUrl: body.youtubeUrl,
            caption: body.caption,
            taggedUserIds: body.taggedUserIds,
          },
        ];

    const createdPhotos = [];
    for (const item of itemsToInsert) {
      const resolved = resolveMediaAttachments(item);
      if (resolved.error) {
        return NextResponse.json({ error: resolved.error }, { status: 400 });
      }
      if (!resolved.imageUrl && !resolved.videoUrl && !resolved.youtubeUrl) {
        continue;
      }

      const photo = await prisma.albumPhoto.create({
        data: {
          albumId: targetAlbumId,
          imageUrl: resolved.imageUrl,
          videoUrl: resolved.videoUrl,
          youtubeUrl: resolved.youtubeUrl,
          title: item.title?.trim() ? item.title.trim().slice(0, 140) : null,
          caption: item.caption?.trim() || null,
          locationName: item.locationName?.trim()
            ? item.locationName.trim().slice(0, 200)
            : null,
          latitude:
            typeof item.latitude === "number" && Number.isFinite(item.latitude)
              ? item.latitude
              : null,
          longitude:
            typeof item.longitude === "number" && Number.isFinite(item.longitude)
              ? item.longitude
              : null,
        },
      });

      const primaryMediaUrl = resolved.imageUrl || resolved.videoUrl || resolved.youtubeUrl;
      const tagIds = item.taggedUserIds ?? body.taggedUserIds ?? [];
      await createMediaTagsForUpload({
        targetType: "ALBUM_PHOTO",
        targetId: photo.id,
        albumPhotoId: photo.id,
        mediaUrl: primaryMediaUrl,
        taggedUserIds: tagIds,
        taggedById: user.id,
      });

      createdPhotos.push(photo);
    }

    if (createdPhotos.length === 0) {
      return NextResponse.json(
        { error: "Upload at least one image/video file or paste a valid URL." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { albumId: targetAlbumId, photo: createdPhotos[0], photos: createdPhotos },
      { status: 201 }
    );
  }

  if (!body.title?.trim()) {
    return NextResponse.json({ error: "Album title is required." }, { status: 400 });
  }

  const album = await prisma.photoAlbum.create({
    data: {
      userId: user.id,
      title: body.title.trim(),
      description: body.description?.trim() || null,
      isPublic: body.isPublic === true,
    },
  });

  return NextResponse.json({ album }, { status: 201 });
}
