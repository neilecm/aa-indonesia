import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSecretaryOrAdmin } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json(
      { error: "Forbidden: Secretary or Admin role required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = (await req.json()) as { auditLogId?: string };

  const current = await prisma.meeting.findUnique({ where: { id } });
  if (!current) {
    return NextResponse.json({ error: "Meeting not found." }, { status: 404 });
  }

  const log = body.auditLogId
    ? await prisma.meetingAuditLog.findUnique({ where: { id: body.auditLogId } })
    : await prisma.meetingAuditLog.findFirst({
        where: { meetingId: id, beforeJson: { not: null } },
        orderBy: { createdAt: "desc" },
      });

  if (!log || log.meetingId !== id || !log.beforeJson) {
    return NextResponse.json({ error: "No previous snapshot found to roll back." }, { status: 400 });
  }

  const prev = JSON.parse(log.beforeJson) as Record<string, unknown>;

  const restored = await prisma.meeting.update({
    where: { id },
    data: {
      title: String(prev.title ?? current.title),
      titleId: String(prev.titleId ?? current.titleId),
      city: String(prev.city ?? current.city),
      dayOfWeek: Number(prev.dayOfWeek ?? current.dayOfWeek),
      time24: String(prev.time24 ?? current.time24),
      timezone: String(prev.timezone ?? current.timezone),
      format: (prev.format as "ZOOM" | "IN_PERSON" | "HYBRID") ?? current.format,
      accessType: (prev.accessType as "OPEN" | "CLOSED") ?? current.accessType,
      venueName: (prev.venueName as string | null) ?? null,
      address: (prev.address as string | null) ?? null,
      entryNotes: (prev.entryNotes as string | null) ?? null,
      entryNotesId: (prev.entryNotesId as string | null) ?? null,
      lat: (prev.lat as number | null) ?? null,
      lng: (prev.lng as number | null) ?? null,
      zoomUrl: (prev.zoomUrl as string | null) ?? null,
      zoomMeetingId: (prev.zoomMeetingId as string | null) ?? null,
      zoomPasscode: (prev.zoomPasscode as string | null) ?? null,
      contactNote: (prev.contactNote as string | null) ?? null,
      isPaused: Boolean(prev.isPaused ?? false),
      pauseReason: (prev.pauseReason as string | null) ?? null,
      isActive: Boolean(prev.isActive ?? true),
    },
  });

  await prisma.meetingAuditLog.create({
    data: {
      meetingId: id,
      action: "ROLLBACK",
      beforeJson: JSON.stringify(current),
      afterJson: JSON.stringify(restored),
      changedById: actor.id,
    },
  });

  return NextResponse.json({ meeting: restored });
}
