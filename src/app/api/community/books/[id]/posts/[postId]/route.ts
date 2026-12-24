import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { resolveMediaAttachments } from "@/lib/media";

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string; postId: string }> }
) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const { id: bookId, postId } = await ctx.params;
  const post = await prisma.bookPost.findUnique({ where: { id: postId } });
  if (!post || post.bookId !== bookId) {
    return NextResponse.json({ error: "Reading note not found." }, { status: 404 });
  }

  if (post.authorId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Only the author or an administrator can edit this note." }, { status: 403 });
  }

  let body: {
    content?: unknown;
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

  const nextContent = typeof body.content === "string" ? body.content.trim() : post.content;
  const hasMediaChange =
    body.removeMedia === true ||
    body.imageUrl !== undefined ||
    body.videoUrl !== undefined ||
    body.youtubeUrl !== undefined;

  let nextMedia = {
    imageUrl: post.imageUrl,
    videoUrl: post.videoUrl,
    youtubeUrl: post.youtubeUrl,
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
  if (!nextContent && !hasAnyMedia) {
    return NextResponse.json({ error: "Please enter a note or attach an image/video." }, { status: 400 });
  }

  try {
    const updated = await prisma.bookPost.update({
      where: { id: postId },
      data: {
        content: nextContent,
        imageUrl: nextMedia.imageUrl,
        videoUrl: nextMedia.videoUrl,
        youtubeUrl: nextMedia.youtubeUrl,
      },
      include: { author: { select: { id: true, displayName: true } } },
    });
    return NextResponse.json({ post: updated });
  } catch (err) {
    console.error("[PATCH /api/community/books/[id]/posts/[postId]]", err);
    return NextResponse.json({ error: "Unable to save changes right now. Please try again." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string; postId: string }> }
) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const { id: bookId, postId } = await ctx.params;
  const post = await prisma.bookPost.findUnique({ where: { id: postId } });
  if (!post || post.bookId !== bookId) {
    return NextResponse.json({ error: "Reading note not found." }, { status: 404 });
  }

  if (post.authorId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Only the author or an administrator can delete this note." }, { status: 403 });
  }

  await prisma.bookPost.delete({ where: { id: postId } });
  return NextResponse.json({ ok: true });
}
