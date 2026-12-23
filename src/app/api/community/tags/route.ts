import { NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pendingTags = await prisma.mediaTag.findMany({
    where: { taggedUserId: viewer.id, status: "PENDING" },
    include: {
      taggedBy: { select: { id: true, displayName: true } },
      albumPhoto: {
        select: {
          id: true,
          caption: true,
          imageUrl: true,
          videoUrl: true,
          album: { select: { id: true, title: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ pendingTags });
}
