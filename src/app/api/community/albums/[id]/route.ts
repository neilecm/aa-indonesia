import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const album = await prisma.photoAlbum.findUnique({ where: { id } });
  if (!album) {
    return NextResponse.json({ error: "Album not found." }, { status: 404 });
  }

  if (album.userId !== viewer.id && viewer.role !== "ADMIN" && viewer.role !== "SECRETARY") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const photoId = searchParams.get("photoId");

  if (photoId) {
    await prisma.albumPhoto.deleteMany({
      where: { id: photoId, albumId: id },
    });
    return NextResponse.json({ ok: true, deletedPhotoId: photoId });
  }

  await prisma.photoAlbum.delete({ where: { id } });
  return NextResponse.json({ ok: true, deletedAlbumId: id });
}
