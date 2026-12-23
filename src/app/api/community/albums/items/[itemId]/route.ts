import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function parseOptionalCoord(
  value: unknown,
  min: number,
  max: number
): { ok: true; value: number | null } | { ok: false } {
  if (value === undefined || value === null || value === "") {
    return { ok: true, value: null };
  }
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    return { ok: false };
  }
  return { ok: true, value: num };
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ itemId: string }> }
) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { itemId } = await ctx.params;
  const existing = await prisma.albumPhoto.findUnique({
    where: { id: itemId },
    include: { album: { select: { userId: true } } },
  });

  if (!existing) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  if (existing.album.userId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    title?: string | null;
    caption?: string | null;
    locationName?: string | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
  };

  const data: {
    title?: string | null;
    caption?: string | null;
    locationName?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } = {};

  if (body.title !== undefined) {
    const trimmed = typeof body.title === "string" ? body.title.trim() : "";
    data.title = trimmed ? trimmed.slice(0, 140) : null;
  }

  if (body.caption !== undefined) {
    const trimmed = typeof body.caption === "string" ? body.caption.trim() : "";
    data.caption = trimmed ? trimmed.slice(0, 1000) : null;
  }

  if (body.locationName !== undefined) {
    const trimmed =
      typeof body.locationName === "string" ? body.locationName.trim() : "";
    data.locationName = trimmed ? trimmed.slice(0, 200) : null;
  }

  if (body.latitude !== undefined) {
    const parsed = parseOptionalCoord(body.latitude, -90, 90);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: "Invalid latitude value." },
        { status: 400 }
      );
    }
    data.latitude = parsed.value;
  }

  if (body.longitude !== undefined) {
    const parsed = parseOptionalCoord(body.longitude, -180, 180);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: "Invalid longitude value." },
        { status: 400 }
      );
    }
    data.longitude = parsed.value;
  }

  const updated = await prisma.albumPhoto.update({
    where: { id: itemId },
    data,
    select: {
      id: true,
      albumId: true,
      imageUrl: true,
      videoUrl: true,
      youtubeUrl: true,
      title: true,
      caption: true,
      locationName: true,
      latitude: true,
      longitude: true,
    },
  });

  return NextResponse.json({ item: updated });
}
