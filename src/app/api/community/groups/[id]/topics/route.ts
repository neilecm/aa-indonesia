import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { kademliaPutRecord } from "@/lib/kademlia";
import { resolveMediaAttachments } from "@/lib/media";
import { createMediaTagsForUpload } from "@/lib/tags";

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
    title?: string;
    body?: string;
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
    taggedUserIds?: string[];
    pollQuestion?: string;
    pollOptions?: string[];
  };

  if (body.pollQuestion?.trim() && Array.isArray(body.pollOptions)) {
    const cleanOptions = body.pollOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      return NextResponse.json({ error: "Polls need at least 2 options." }, { status: 400 });
    }
    const poll = await prisma.communityPoll.create({
      data: {
        communityId: id,
        creatorId: user.id,
        question: body.pollQuestion.trim(),
        options: { create: cleanOptions.map((label) => ({ label })) },
      },
      include: { options: { include: { _count: { select: { votes: true } } } } },
    });
    await kademliaPutRecord(`poll:${poll.id}`, poll);
    return NextResponse.json({ poll }, { status: 201 });
  }

  if (!body.title?.trim() || !body.body?.trim()) {
    return NextResponse.json({ error: "Topic title and body are required." }, { status: 400 });
  }

  const resolved = resolveMediaAttachments(body);
  if (resolved.error) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  const topic = await prisma.forumTopic.create({
    data: {
      communityId: id,
      authorId: user.id,
      title: body.title.trim(),
      body: body.body.trim(),
      imageUrl: resolved.imageUrl,
      videoUrl: resolved.videoUrl,
      youtubeUrl: resolved.youtubeUrl,
    },
  });

  const mediaUrl = resolved.imageUrl || resolved.videoUrl || resolved.youtubeUrl;
  if (mediaUrl && body.taggedUserIds?.length) {
    await createMediaTagsForUpload({
      targetType: "TOPIC",
      targetId: topic.id,
      mediaUrl,
      taggedUserIds: body.taggedUserIds,
      taggedById: user.id,
    });
  }

  await kademliaPutRecord(`topic:${topic.id}`, topic);

  return NextResponse.json({ topic }, { status: 201 });
}
