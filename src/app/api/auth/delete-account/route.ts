import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { kademliaDeleteRecord } from "@/lib/kademlia";

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Delete member's encrypted Kademlia album media
  const albums = await prisma.photoAlbum.findMany({
    where: { userId: user.id },
    include: { photos: { select: { imageUrl: true, videoUrl: true } } },
  });

  for (const album of albums) {
    for (const p of album.photos) {
      for (const url of [p.imageUrl, p.videoUrl]) {
        if (url && url.startsWith("/api/media/")) {
          const mediaId = url.replace("/api/media/", "");
          await kademliaDeleteRecord(mediaId).catch(() => {});
        }
      }
    }
  }

  // Anonymize/clean up relations that don't cascade automatically
  await prisma.meeting.updateMany({ where: { ownerId: user.id }, data: { ownerId: null } });
  await prisma.helplineContact.updateMany({ where: { ownerId: user.id }, data: { ownerId: null } });
  await prisma.meetingSuggestion.deleteMany({ where: { submittedById: user.id } });
  await prisma.meetingSuggestion.updateMany({
    where: { reviewedById: user.id },
    data: { reviewedById: null },
  });
  await prisma.meetingAuditLog.deleteMany({ where: { changedById: user.id } });
  await prisma.moderationReport.deleteMany({ where: { reporterId: user.id } });
  await prisma.moderationReport.updateMany({
    where: { resolvedById: user.id },
    data: { resolvedById: null },
  });
  await prisma.inviteCode.deleteMany({ where: { createdById: user.id } });
  await prisma.community.deleteMany({ where: { createdById: user.id } });

  await prisma.user.delete({ where: { id: user.id } });
  await clearSessionCookie();

  return NextResponse.json({ ok: true });
}
