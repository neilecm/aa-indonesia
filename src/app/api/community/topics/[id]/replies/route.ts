import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { resolveMediaAttachments } from "@/lib/media";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as {
    body?: string;
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
  };

  const resolved = resolveMediaAttachments(body);
  if (resolved.error) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  const trimmedBody = body.body?.trim() || "";
  if (!trimmedBody && !resolved.imageUrl && !resolved.videoUrl && !resolved.youtubeUrl) {
    return NextResponse.json(
      { error: "Reply text or image/video attachment is required." },
      { status: 400 }
    );
  }

  const reply = await prisma.forumReply.create({
    data: {
      topicId: id,
      authorId: user.id,
      body: trimmedBody,
      imageUrl: resolved.imageUrl,
      videoUrl: resolved.videoUrl,
      youtubeUrl: resolved.youtubeUrl,
    },
  });

  await prisma.forumTopic.update({
    where: { id },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({ reply }, { status: 201 });
}
