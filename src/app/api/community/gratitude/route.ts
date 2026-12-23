import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { resolveMediaAttachments } from "@/lib/media";

export async function POST(req: NextRequest) {
  const author = await getApprovedUser();
  if (!author) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  const body = (await req.json()) as {
    recipientId?: string;
    body?: string;
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
  };
  if (!body.recipientId || !body.body?.trim()) {
    return NextResponse.json({ error: "Recipient and note text are required." }, { status: 400 });
  }

  if (body.recipientId === author.id) {
    return NextResponse.json(
      { error: "Gratitude notes are written for other members." },
      { status: 400 }
    );
  }

  const resolved = resolveMediaAttachments(body);
  if (resolved.error) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  const note = await prisma.gratitudeNote.create({
    data: {
      recipientId: body.recipientId,
      authorId: author.id,
      body: body.body.trim(),
      imageUrl: resolved.imageUrl,
      videoUrl: resolved.videoUrl,
      youtubeUrl: resolved.youtubeUrl,
      approved: false,
    },
  });

  return NextResponse.json({ note }, { status: 201 });
}
