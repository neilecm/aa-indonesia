import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { normalizeZoomJoinUrl } from "@/lib/zoom";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const suggestion = await prisma.meetingSuggestion.findUnique({ where: { id } });
  if (!suggestion) {
    return NextResponse.json({ error: "Suggestion not found." }, { status: 404 });
  }

  const body = (await req.json()) as { decision?: "APPROVED" | "REJECTED" };
  if (body.decision !== "APPROVED" && body.decision !== "REJECTED") {
    return NextResponse.json({ error: "Decision must be APPROVED or REJECTED." }, { status: 400 });
  }

  if (body.decision === "APPROVED") {
    const proposed = JSON.parse(suggestion.proposedDataJson) as Record<string, unknown>;
    if (suggestion.meetingId) {
      const before = await prisma.meeting.findUnique({ where: { id: suggestion.meetingId } });
      if (before) {
        const after = await prisma.meeting.update({
          where: { id: suggestion.meetingId },
          data: {
            ...(typeof proposed.time24 === "string" ? { time24: proposed.time24 } : {}),
            ...(typeof proposed.address === "string" ? { address: proposed.address } : {}),
            ...(typeof proposed.venueName === "string" ? { venueName: proposed.venueName } : {}),
            ...(typeof proposed.zoomUrl === "string"
              ? { zoomUrl: normalizeZoomJoinUrl(proposed.zoomUrl, before.zoomMeetingId) }
              : {}),
            ...(typeof proposed.entryNotes === "string" ? { entryNotes: proposed.entryNotes } : {}),
            ...(typeof proposed.isPaused === "boolean" ? { isPaused: proposed.isPaused } : {}),
            ...(typeof proposed.pauseReason === "string" ? { pauseReason: proposed.pauseReason } : {}),
          },
        });
        await prisma.meetingAuditLog.create({
          data: {
            meetingId: before.id,
            action: "UPDATE",
            beforeJson: JSON.stringify(before),
            afterJson: JSON.stringify(after),
            changedById: actor.id,
          },
        });
      }
    } else if (typeof proposed.title === "string" && typeof proposed.city === "string") {
      const created = await prisma.meeting.create({
        data: {
          title: proposed.title,
          titleId: String(proposed.titleId ?? proposed.title),
          city: proposed.city.toLowerCase(),
          dayOfWeek: Number(proposed.dayOfWeek ?? 0),
          time24: String(proposed.time24 ?? "19:00"),
          timezone: String(proposed.timezone ?? "Asia/Jakarta"),
          format: (proposed.format as "ZOOM" | "IN_PERSON" | "HYBRID") ?? "ZOOM",
          accessType: (proposed.accessType as "OPEN" | "CLOSED") ?? "OPEN",
          venueName: (proposed.venueName as string) || null,
          address: (proposed.address as string) || null,
          zoomUrl: normalizeZoomJoinUrl(proposed.zoomUrl as string | undefined, null),
          entryNotes: (proposed.entryNotes as string) || null,
        },
      });
      await prisma.meetingAuditLog.create({
        data: {
          meetingId: created.id,
          action: "CREATE",
          beforeJson: null,
          afterJson: JSON.stringify(created),
          changedById: actor.id,
        },
      });
    }
  }

  const updated = await prisma.meetingSuggestion.update({
    where: { id },
    data: {
      status: body.decision,
      reviewedById: actor.id,
    },
  });

  return NextResponse.json({ suggestion: updated });
}
