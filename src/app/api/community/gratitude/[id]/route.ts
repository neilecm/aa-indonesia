import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { decryptText, encryptText } from "@/lib/crypto";

function parseStoredItems(raw: string): string[] {
  const plain = raw.startsWith("enc:v1:") ? decryptText(raw) ?? "[]" : raw;
  try {
    const parsed = JSON.parse(plain);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
    }
  } catch {
    // fallback
  }
  return plain
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as {
    approved?: boolean;
    hidden?: boolean;
    items?: unknown[];
    isPublic?: boolean;
  };

  if (body.items !== undefined || body.isPublic !== undefined) {
    const entry = await prisma.gratitudeEntry.findUnique({ where: { id } });
    if (entry) {
      if (entry.userId !== viewer.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const nextItems = Array.isArray(body.items)
        ? body.items
            .map((x) => (typeof x === "string" ? x.trim().slice(0, 240) : ""))
            .filter(Boolean)
            .slice(0, 3)
        : parseStoredItems(entry.items);

      if (nextItems.length === 0) {
        return NextResponse.json({ error: "Please enter at least 1 gratitude item." }, { status: 400 });
      }

      const nextPublic = typeof body.isPublic === "boolean" ? body.isPublic : entry.isPublic;
      const serialized = JSON.stringify(nextItems);
      const storedItems = nextPublic ? serialized : (encryptText(serialized) ?? serialized);

      const updated = await prisma.gratitudeEntry.update({
        where: { id },
        data: { items: storedItems, isPublic: nextPublic },
      });

      return NextResponse.json({
        entry: {
          id: updated.id,
          dateKey: updated.dateKey,
          items: nextItems,
          isPublic: updated.isPublic,
        },
      });
    }
  }

  const note = await prisma.gratitudeNote.findUnique({ where: { id } });
  if (!note) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }

  if (note.recipientId !== viewer.id && viewer.role !== "ADMIN" && viewer.role !== "SECRETARY") {
    return NextResponse.json(
      { error: "Only the recipient can approve or hide this note." },
      { status: 403 }
    );
  }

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
