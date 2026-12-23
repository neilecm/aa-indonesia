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
