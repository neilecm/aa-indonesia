import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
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

  if (album.userId !== viewer.id && !isPrivilegedRole(viewer.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    title?: unknown;
    description?: unknown;
    isPublic?: unknown;
  };

  const data: {
    title?: string;
    description?: string | null;
    isPublic?: boolean;
  } = {};

  if (body.title !== undefined) {
    const trimmed = typeof body.title === "string" ? body.title.trim() : "";
    if (!trimmed) {
      return NextResponse.json(
        { error: "Album title cannot be empty." },
        { status: 400 }
      );
    }
    data.title = trimmed.slice(0, 140);
  }

  if (body.description !== undefined) {
    const trimmed =
      typeof body.description === "string" ? body.description.trim() : "";
    data.description = trimmed ? trimmed.slice(0, 500) : null;
  }

  if (body.isPublic !== undefined) {
    if (typeof body.isPublic !== "boolean") {
      return NextResponse.json(
        { error: "isPublic must be a boolean." },
        { status: 400 }
      );
    }
    data.isPublic = body.isPublic;
  }

  const updated = await prisma.photoAlbum.update({
    where: { id },
    data,
    select: {
      id: true,
      title: true,
      description: true,
      isPublic: true,
      userId: true,
    },
  });

  return NextResponse.json({ album: updated });
}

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

  if (album.userId !== viewer.id && !isPrivilegedRole(viewer.role)) {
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
