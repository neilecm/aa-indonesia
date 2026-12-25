import { NextRequest, NextResponse } from "next/server";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Admin or Secretary login required." }, { status: 403 });
  }

  const { id } = await context.params;
  const target = await prisma.venuePhoto.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  try {
    const body = (await req.json()) as {
      caption?: string | null;
      isCover?: boolean;
      sortOrder?: number;
    };

    if (body.isCover === true) {
      await prisma.venuePhoto.updateMany({
        where: { venueSlug: target.venueSlug },
        data: { isCover: false },
      });
    }

    const updated = await prisma.venuePhoto.update({
      where: { id },
      data: {
        ...(body.caption !== undefined
          ? {
              caption:
                typeof body.caption === "string" && body.caption.trim()
                  ? body.caption.trim().slice(0, 240)
                  : null,
            }
          : {}),
        ...(typeof body.isCover === "boolean" ? { isCover: body.isCover } : {}),
        ...(typeof body.sortOrder === "number" && Number.isFinite(body.sortOrder)
          ? { sortOrder: Math.trunc(body.sortOrder) }
          : {}),
      },
    });

    return NextResponse.json({ photo: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update venue photo." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Admin or Secretary login required." }, { status: 403 });
  }

  const { id } = await context.params;
  const target = await prisma.venuePhoto.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  await prisma.venuePhoto.delete({ where: { id } });

  if (target.isCover) {
    const nextFirst = await prisma.venuePhoto.findFirst({
      where: { venueSlug: target.venueSlug },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    if (nextFirst) {
      await prisma.venuePhoto.update({
        where: { id: nextFirst.id },
        data: { isCover: true },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
