import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { kademliaPutRecord } from "@/lib/kademlia";
import { resolveMediaAttachments } from "@/lib/media";
import { createMediaTagsForUpload } from "@/lib/tags";

export async function POST(req: NextRequest) {
  const author = await getApprovedUser();
  if (!author) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      recipientId?: string;
      body?: string;
      youtubeUrl?: string;
      imageUrl?: string;
      videoUrl?: string;
      isPublic?: boolean;
      taggedUserIds?: string[];
    };

    if (!body.recipientId || !body.body?.trim()) {
      return NextResponse.json({ error: "Recipient and message body are required." }, { status: 400 });
    }

    const recipient = await prisma.user.findUnique({ where: { id: body.recipientId } });
    if (!recipient || recipient.status !== "APPROVED") {
      return NextResponse.json({ error: "Recipient not found." }, { status: 404 });
    }

    const resolved = resolveMediaAttachments(body);
    if (resolved.error) {
      return NextResponse.json({ error: resolved.error }, { status: 400 });
    }

    const scrap = await prisma.scrap.create({
      data: {
        recipientId: recipient.id,
        authorId: author.id,
        body: body.body.trim(),
        youtubeUrl: resolved.youtubeUrl,
        imageUrl: resolved.imageUrl,
        videoUrl: resolved.videoUrl,
        isPublic: body.isPublic === true,
      },
      include: {
        author: { select: { id: true, displayName: true } },
      },
    });

    const mediaUrl = resolved.imageUrl || resolved.videoUrl || resolved.youtubeUrl;
    const explicitTagIds = Array.isArray(body.taggedUserIds)
      ? body.taggedUserIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
      : [];
    if (mediaUrl && explicitTagIds.length > 0) {
      await createMediaTagsForUpload({
        targetType: "SCRAP",
        targetId: scrap.id,
        mediaUrl,
        taggedUserIds: explicitTagIds,
        taggedById: author.id,
      });
    }

    await kademliaPutRecord(`scrap:${scrap.id}`, scrap);

    return NextResponse.json({ scrap }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to post scrap." }, { status: 500 });
  }
}
