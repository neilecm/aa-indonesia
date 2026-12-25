import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { kademliaDeleteRecord, kademliaPutRecord } from "@/lib/kademlia";
import { resolveMediaAttachments } from "@/lib/media";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const { id } = await ctx.params;
  const scrap = await prisma.scrap.findUnique({ where: { id } });
  if (!scrap) return NextResponse.json({ error: "Scrap not found." }, { status: 404 });

  if (scrap.authorId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Only the author or an administrator can edit this post." }, { status: 403 });
  }

  let body: {
    body?: unknown;
    imageUrl?: string | null;
    videoUrl?: string | null;
    youtubeUrl?: string | null;
    removeMedia?: boolean;
    isPublic?: boolean;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request data." }, { status: 400 });
  }

  const nextBody = typeof body.body === "string" ? body.body.trim() : scrap.body;
  const nextIsPublic = typeof body.isPublic === "boolean" ? body.isPublic : scrap.isPublic;
  const hasMediaChange =
    body.removeMedia === true ||
    body.imageUrl !== undefined ||
    body.videoUrl !== undefined ||
    body.youtubeUrl !== undefined;

  let nextMedia = {
    imageUrl: scrap.imageUrl,
    videoUrl: scrap.videoUrl,
    youtubeUrl: scrap.youtubeUrl,
  };

  if (body.removeMedia === true) {
    nextMedia = { imageUrl: null, videoUrl: null, youtubeUrl: null };
  } else if (hasMediaChange) {
    const resolved = resolveMediaAttachments({
      imageUrl: body.imageUrl,
      videoUrl: body.videoUrl,
      youtubeUrl: body.youtubeUrl,
    });
    if (resolved.error) {
      return NextResponse.json({ error: resolved.error }, { status: 400 });
    }
    nextMedia = {
      imageUrl: resolved.imageUrl,
      videoUrl: resolved.videoUrl,
      youtubeUrl: resolved.youtubeUrl,
    };
  }

  const hasAnyMedia = Boolean(nextMedia.imageUrl || nextMedia.videoUrl || nextMedia.youtubeUrl);
  if (!nextBody && !hasAnyMedia) {
    return NextResponse.json({ error: "Please enter a message or attach an image/video." }, { status: 400 });
  }

  try {
    const updated = await prisma.scrap.update({
      where: { id },
      data: {
        body: nextBody,
        imageUrl: nextMedia.imageUrl,
        videoUrl: nextMedia.videoUrl,
        youtubeUrl: nextMedia.youtubeUrl,
        isPublic: nextIsPublic,
      },
      include: {
        author: { select: { id: true, displayName: true } },
      },
    });
    if (body.removeMedia === true) {
      await prisma.mediaTag.deleteMany({ where: { targetType: "SCRAP", targetId: id } });
    } else if (hasMediaChange) {
      const nextMediaUrl = nextMedia.imageUrl || nextMedia.videoUrl || nextMedia.youtubeUrl;
      if (nextMediaUrl) {
        await prisma.mediaTag.updateMany({
          where: { targetType: "SCRAP", targetId: id },
          data: { mediaUrl: nextMediaUrl },
        });
      } else {
        await prisma.mediaTag.deleteMany({ where: { targetType: "SCRAP", targetId: id } });
      }
    }
    await kademliaPutRecord(`scrap:${updated.id}`, updated).catch(() => {});
    return NextResponse.json({ scrap: updated });
  } catch (err) {
    console.error("[PATCH /api/community/scraps/[id]]", err);
    return NextResponse.json({ error: "Unable to save changes right now. Please try again." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const { id } = await ctx.params;
  const scrap = await prisma.scrap.findUnique({ where: { id } });
  if (!scrap) return NextResponse.json({ error: "Scrap not found." }, { status: 404 });

  if (scrap.authorId !== user.id && scrap.recipientId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Only the author, profile owner, or administrator can delete this post." }, { status: 403 });
  }

  try {
    await prisma.mediaTag.deleteMany({ where: { targetType: "SCRAP", targetId: id } });
    await prisma.scrap.delete({ where: { id } });
    await kademliaDeleteRecord(`scrap:${id}`).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/community/scraps/[id]]", err);
    return NextResponse.json({ error: "Unable to delete this post right now. Please try again." }, { status: 500 });
  }
}
