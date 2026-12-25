import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { kademliaReadMedia } from "@/lib/kademlia";
import { prisma } from "@/lib/prisma";
import { canViewerAccessMediaRecord } from "@/lib/tags";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const mediaUrl = `/api/media/${id}`;
  const viewer = await getApprovedUser();

  if (!viewer) {
    const [publicMeeting, publicVenuePhoto, albumOrTag, scrapMedia] = await Promise.all([
      prisma.meeting.findFirst({
        where: {
          isActive: true,
          isHiddenByReport: false,
          OR: [{ imageUrl: mediaUrl }, { videoUrl: mediaUrl }],
        },
        select: { id: true },
      }),
      prisma.venuePhoto.findFirst({
        where: { url: mediaUrl },
        select: { id: true },
      }),
      prisma.albumPhoto.findFirst({
        where: { OR: [{ imageUrl: mediaUrl }, { videoUrl: mediaUrl }] },
        select: { id: true },
      }),
      prisma.scrap.findFirst({
        where: { OR: [{ imageUrl: mediaUrl }, { videoUrl: mediaUrl }] },
        select: { id: true },
      }),
    ]);

    if ((!publicMeeting && !publicVenuePhoto) || albumOrTag || scrapMedia) {
      return NextResponse.json(
        { error: "Registered member authentication required to view media." },
        { status: 401 }
      );
    }
  } else {
    const viewerIsPrivileged = isPrivilegedRole(viewer.role);

    // 1. Check if this media belongs to a member's private PhotoAlbum
    const albumPhoto = await prisma.albumPhoto.findFirst({
      where: { OR: [{ imageUrl: mediaUrl }, { videoUrl: mediaUrl }] },
      include: {
        album: { select: { userId: true, isPublic: true } },
        tags: { select: { taggedUserId: true, taggedById: true, status: true } },
      },
    });

    if (albumPhoto) {
      if (
        !canViewerAccessMediaRecord({
          viewerId: viewer.id,
          viewerIsPrivileged,
          albumPhoto,
        })
      ) {
        return NextResponse.json(
          { error: "This album photo/video is private or awaiting approval from tagged members." },
          { status: 403 }
        );
      }
    } else {
      // 2. Check if this media belongs to a Scrapbook post (enforce isPublic + tag consent)
      const scrap = await prisma.scrap.findFirst({
        where: { OR: [{ imageUrl: mediaUrl }, { videoUrl: mediaUrl }] },
        select: { id: true, authorId: true, recipientId: true, isPublic: true },
      });
      if (scrap) {
        const scrapTags = await prisma.mediaTag.findMany({
          where: { targetType: "SCRAP", targetId: scrap.id },
          select: { taggedUserId: true, taggedById: true, status: true },
        });
        if (
          !canViewerAccessMediaRecord({
            viewerId: viewer.id,
            viewerIsPrivileged,
            scrap: { ...scrap, tags: scrapTags },
          })
        ) {
          return NextResponse.json(
            { error: "This scrapbook media is private or awaiting approval from tagged members." },
            { status: 403 }
          );
        }
      } else {
        // 3. For other non-album media (e.g. Forum Topic), enforce tagged-member consent if tags exist
        const directTags = await prisma.mediaTag.findMany({
          where: { mediaUrl },
          select: { taggedUserId: true, taggedById: true, status: true },
        });
        if (
          directTags.length > 0 &&
          !canViewerAccessMediaRecord({
            viewerId: viewer.id,
            viewerIsPrivileged,
            directTags,
          })
        ) {
          return NextResponse.json(
            { error: "This media is awaiting approval from tagged members." },
            { status: 403 }
          );
        }
      }
    }
  }

  const media = await kademliaReadMedia(id);
  if (!media) {
    return NextResponse.json({ error: "Media not found." }, { status: 404 });
  }

  const total = media.bytes.length;
  const rangeHeader = req.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = Number(startStr) || 0;
    const end = endStr ? Math.min(Number(endStr), total - 1) : total - 1;
    if (start >= total || start > end) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${total}` },
      });
    }
    const slice = media.bytes.subarray(start, end + 1);
    return new NextResponse(new Uint8Array(slice), {
      status: 206,
      headers: {
        "Content-Type": media.contentType,
        "Content-Range": `bytes ${start}-${end}/${total}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(slice.length),
        "Cache-Control": "private, no-store",
      },
    });
  }

  return new NextResponse(new Uint8Array(media.bytes), {
    status: 200,
    headers: {
      "Content-Type": media.contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(total),
      "Cache-Control": "private, no-store",
    },
  });
}
