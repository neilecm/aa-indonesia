import { prisma } from "./prisma";
import type { MediaTagStatus } from "@prisma/client";

export interface SimpleMediaTag {
  id: string;
  taggedUserId: string;
  taggedById: string;
  status: MediaTagStatus;
  taggedUser?: { id: string; displayName: string };
}

/**
 * Visibility for Scrapbook & Forum Topic media:
 * - Zero tags -> visible to approved members on that wall/forum.
 * - All tags APPROVED -> visible to approved members.
 * - Any PENDING/REJECTED tag -> visible ONLY to uploader or tagged member(s).
 */
export function canViewerSeeTaggedMedia(
  tags: Pick<SimpleMediaTag, "taggedUserId" | "taggedById" | "status">[],
  viewerId: string,
  uploaderId: string
): boolean {
  if (!tags || tags.length === 0) return true;
  if (tags.every((t) => t.status === "APPROVED")) return true;
  if (viewerId === uploaderId) return true;
  return tags.some((t) => t.taggedUserId === viewerId || t.taggedById === viewerId);
}

/**
 * Visibility for Member Photo & Video Albums:
 * - Every member's album is PRIVATE to themselves by default (0 tags -> owner ONLY).
 * - If other member(s) are tagged -> pending/rejected items are visible ONLY to owner + tagged user(s).
 * - Once EVERY tagged member approves -> visible to ALL enrolled/approved members.
 */
export function canViewerSeeAlbumMedia(
  tags: Pick<SimpleMediaTag, "taggedUserId" | "taggedById" | "status">[],
  viewerId: string,
  ownerId: string,
  albumIsPublic = false
): boolean {
  if (viewerId === ownerId) return true;
  if (!tags || tags.length === 0) return albumIsPublic;
  if (tags.every((t) => t.status === "APPROVED")) return true;
  return tags.some((t) => t.taggedUserId === viewerId || t.taggedById === viewerId);
}

/**
 * Visibility for Scrapbook posts and attached media:
 * - Author, wall recipient, and ADMIN/SECRETARY can always view.
 * - If tags exist and any tag is PENDING/REJECTED, only author, recipient, privileged, or tagged/tagger can view.
 * - If isPublic === true (and no pending/rejected tags block it), all approved members can view.
 * - If isPublic === false, only visible to other approved members if tagged and all tags are APPROVED.
 */
export function canViewerSeeScrap(
  scrap: { authorId: string; recipientId: string; isPublic: boolean },
  tags: Pick<SimpleMediaTag, "taggedUserId" | "taggedById" | "status">[],
  viewerId: string,
  viewerIsPrivileged = false
): boolean {
  if (
    viewerId === scrap.authorId ||
    viewerId === scrap.recipientId ||
    viewerIsPrivileged
  ) {
    return true;
  }

  const hasTags = Boolean(tags && tags.length > 0);
  if (hasTags) {
    const allApproved = tags.every((t) => t.status === "APPROVED");
    if (!allApproved) {
      return tags.some((t) => t.taggedUserId === viewerId || t.taggedById === viewerId);
    }
    return true;
  }

  return scrap.isPublic;
}

export function canViewerAccessMediaRecord(input: {
  viewerId: string;
  viewerIsPrivileged: boolean;
  albumPhoto?: {
    album: { userId: string; isPublic: boolean };
    tags: Pick<SimpleMediaTag, "taggedUserId" | "taggedById" | "status">[];
  } | null;
  scrap?: {
    authorId: string;
    recipientId: string;
    isPublic: boolean;
    tags: Pick<SimpleMediaTag, "taggedUserId" | "taggedById" | "status">[];
  } | null;
  directTags?: Pick<SimpleMediaTag, "taggedUserId" | "taggedById" | "status">[];
}): boolean {
  if (input.viewerIsPrivileged) return true;
  if (input.albumPhoto) {
    return canViewerSeeAlbumMedia(
      input.albumPhoto.tags,
      input.viewerId,
      input.albumPhoto.album.userId,
      input.albumPhoto.album.isPublic
    );
  }
  if (input.scrap) {
    return canViewerSeeScrap(
      input.scrap,
      input.scrap.tags,
      input.viewerId,
      input.viewerIsPrivileged
    );
  }
  if (input.directTags && input.directTags.length > 0) {
    return canViewerSeeTaggedMedia(
      input.directTags,
      input.viewerId,
      input.directTags[0].taggedById
    );
  }
  return true;
}

export async function createMediaTagsForUpload(input: {
  targetType: "ALBUM_PHOTO" | "SCRAP" | "TOPIC";
  targetId: string;
  albumPhotoId?: string;
  mediaUrl: string | null | undefined;
  taggedUserIds?: string[];
  taggedById: string;
}) {
  if (!input.mediaUrl || !Array.isArray(input.taggedUserIds) || input.taggedUserIds.length === 0) {
    return [];
  }

  const uniqueIds = Array.from(
    new Set(input.taggedUserIds.map((id) => id.trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) return [];

  const validUsers = await prisma.user.findMany({
    where: { id: { in: uniqueIds }, status: "APPROVED" },
    select: { id: true },
  });

  const created = [];
  for (const u of validUsers) {
    const status: MediaTagStatus = u.id === input.taggedById ? "APPROVED" : "PENDING";
    const row = await prisma.mediaTag.upsert({
      where: {
        targetType_targetId_taggedUserId: {
          targetType: input.targetType,
          targetId: input.targetId,
          taggedUserId: u.id,
        },
      },
      update: {
        mediaUrl: input.mediaUrl,
        status,
      },
      create: {
        mediaUrl: input.mediaUrl,
        targetType: input.targetType,
        targetId: input.targetId,
        albumPhotoId: input.albumPhotoId ?? null,
        taggedUserId: u.id,
        taggedById: input.taggedById,
        status,
      },
    });
    created.push(row);
  }
  return created;
}
