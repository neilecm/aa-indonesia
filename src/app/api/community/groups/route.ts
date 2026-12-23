import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { kademliaPutRecord } from "@/lib/kademlia";
import { resolveMediaAttachments } from "@/lib/media";

export async function GET() {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  const communities = await prisma.community.findMany({
    include: {
      _count: { select: { members: true, topics: true, polls: true } },
      members: { where: { userId: user.id }, select: { id: true, role: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ communities });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  const body = (await req.json()) as {
    name?: string;
    nameId?: string;
    description?: string;
    descriptionId?: string;
    iconEmoji?: string;
    category?: string;
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
  };

  if (!body.name?.trim() || !body.description?.trim()) {
    return NextResponse.json(
      { error: "Community name and description are required." },
      { status: 400 }
    );
  }

  const resolved = resolveMediaAttachments(body);
  if (resolved.error) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  const baseSlug = body.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = `${baseSlug || "group"}-${Date.now().toString(36).slice(-4)}`;

  const community = await prisma.community.create({
    data: {
      slug,
      name: body.name.trim(),
      nameId: (body.nameId || body.name).trim(),
      description: body.description.trim(),
      descriptionId: (body.descriptionId || body.description).trim(),
      iconEmoji: body.iconEmoji || "fellowship",
      category: body.category || "Fellowship",
      imageUrl: resolved.imageUrl,
      videoUrl: resolved.videoUrl,
      youtubeUrl: resolved.youtubeUrl,
      createdById: user.id,
      members: {
        create: { userId: user.id, role: "MODERATOR" },
      },
    },
  });

  await kademliaPutRecord(`community:${community.id}`, community);

  return NextResponse.json({ community }, { status: 201 });
}
