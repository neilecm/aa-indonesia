import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { resolveMediaAttachments } from "@/lib/media";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const { id } = await ctx.params;
  const reply = await prisma.forumReply.findUnique({ where: { id } });
  if (!reply) return NextResponse.json({ error: "Reply not found." }, { status: 404 });

  if (reply.authorId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Only the author or an administrator can edit this reply." }, { status: 403 });
  }

  let body: {
    body?: unknown;
    imageUrl?: string | null;
    videoUrl?: string | null;
    youtubeUrl?: string | null;
    removeMedia?: boolean;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request data." }, { status: 400 });
  }

  const nextBody = typeof body.body === "string" ? body.body.trim() : reply.body;
  const hasMediaChange =
    body.removeMedia === true ||
    body.imageUrl !== undefined ||
    body.videoUrl !== undefined ||
    body.youtubeUrl !== undefined;

  let nextMedia = {
    imageUrl: reply.imageUrl,
    videoUrl: reply.videoUrl,
    youtubeUrl: reply.youtubeUrl,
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
    return NextResponse.json({ error: "Please enter a reply or attach an image/video." }, { status: 400 });
  }

  try {
    const updated = await prisma.forumReply.update({
      where: { id },
      data: {
        body: nextBody,
        imageUrl: nextMedia.imageUrl,
        videoUrl: nextMedia.videoUrl,
        youtubeUrl: nextMedia.youtubeUrl,
      },
      include: { author: { select: { id: true, displayName: true } } },
    });
    return NextResponse.json({ reply: updated });
  } catch (err) {
    console.error("[PATCH /api/community/replies/[id]]", err);
    return NextResponse.json({ error: "Unable to save changes right now. Please try again." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const { id } = await ctx.params;
  const reply = await prisma.forumReply.findUnique({ where: { id } });
  if (!reply) return NextResponse.json({ error: "Reply not found." }, { status: 404 });

  if (reply.authorId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Only the author or an administrator can delete this reply." }, { status: 403 });
  }

  await prisma.forumReply.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
