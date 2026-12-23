import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const note = await prisma.gratitudeNote.findUnique({ where: { id } });
  if (!note) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  if (note.recipientId !== viewer.id && viewer.role !== "ADMIN" && viewer.role !== "SECRETARY") {
    return NextResponse.json(
      { error: "Only the recipient can approve or hide this note." },
      { status: 403 }
    );
  }

  const body = (await req.json()) as { approved?: boolean; hidden?: boolean };
  const updated = await prisma.gratitudeNote.update({
    where: { id },
    data: {
      ...(typeof body.approved === "boolean" ? { approved: body.approved } : {}),
      ...(typeof body.hidden === "boolean" ? { hidden: body.hidden } : {}),
    },
  });

  return NextResponse.json({ note: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const entry = await prisma.gratitudeEntry.findUnique({ where: { id } });
  if (!entry) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }
  if (entry.userId !== viewer.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.gratitudeEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
