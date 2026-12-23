import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { resolveMediaAttachments } from "@/lib/media";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: bookId } = await ctx.params;
  const book = await prisma.bookShare.findUnique({ where: { id: bookId } });
  if (!book || book.hidden) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const body = (await req.json()) as {
    content?: string;
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
  };

  const content = body.content?.trim() ?? "";
  if (!content) {
    return NextResponse.json(
      { error: "Message content is required." },
      { status: 400 }
    );
  }

  const media = resolveMediaAttachments({
    imageUrl: body.imageUrl,
    videoUrl: body.videoUrl,
    youtubeUrl: body.youtubeUrl,
  });
  if (media.error) {
    return NextResponse.json({ error: media.error }, { status: 400 });
  }

  const post = await prisma.bookPost.create({
    data: {
      bookId,
      authorId: user.id,
      content: content.slice(0, 2000),
      imageUrl: media.imageUrl,
      videoUrl: media.videoUrl,
      youtubeUrl: media.youtubeUrl,
    },
    include: { author: { select: { id: true, displayName: true } } },
  });

  return NextResponse.json({ post }, { status: 201 });
}
