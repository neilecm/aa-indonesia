import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { buildWhatsAppShareUrl, formatMeetingWhatsAppText } from "@/lib/whatsapp";
import { resolveMediaAttachments } from "@/lib/media";
import { normalizeZoomJoinUrl } from "@/lib/zoom";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getApprovedUser();
  if (!actor) {
    return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.meeting.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Meeting not found." }, { status: 404 });
  }

  const isOwner = existing.ownerId === actor.id;
  if (!isOwner && actor.role === "MEMBER") {
    return NextResponse.json({ error: "Only the owner can edit this meeting." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const hasMediaField =
      body.imageUrl !== undefined || body.videoUrl !== undefined || body.youtubeUrl !== undefined;
    const resolvedMedia = hasMediaField
      ? resolveMediaAttachments({
          imageUrl: (body.imageUrl as string | null | undefined) ?? undefined,
          videoUrl: (body.videoUrl as string | null | undefined) ?? undefined,
          youtubeUrl: (body.youtubeUrl as string | null | undefined) ?? undefined,
        })
      : null;
    if (resolvedMedia?.error) {
      return NextResponse.json({ error: resolvedMedia.error }, { status: 400 });
    }

    const updated = await prisma.meeting.update({
      where: { id },
      data: {
        ...(typeof body.title === "string" ? { title: body.title.trim() } : {}),
        ...(typeof body.titleId === "string" ? { titleId: body.titleId.trim() } : {}),
        ...(typeof body.city === "string" ? { city: body.city.trim().toLowerCase() } : {}),
        ...(body.dayOfWeek != null ? { dayOfWeek: Number(body.dayOfWeek) } : {}),
        ...(typeof body.time24 === "string" ? { time24: body.time24.trim() } : {}),
        ...(typeof body.timezone === "string" ? { timezone: body.timezone } : {}),
        ...(typeof body.format === "string"
          ? { format: body.format as "ZOOM" | "IN_PERSON" | "HYBRID" }
          : {}),
        ...(typeof body.accessType === "string"
          ? { accessType: body.accessType as "OPEN" | "CLOSED" }
          : {}),
        ...(body.venueName !== undefined ? { venueName: (body.venueName as string) || null } : {}),
        ...(body.address !== undefined ? { address: (body.address as string) || null } : {}),
        ...(body.entryNotes !== undefined
          ? { entryNotes: (body.entryNotes as string) || null }
          : {}),
        ...(body.entryNotesId !== undefined
          ? { entryNotesId: (body.entryNotesId as string) || null }
          : {}),
        ...(body.lat !== undefined ? { lat: body.lat === null ? null : Number(body.lat) } : {}),
        ...(body.lng !== undefined ? { lng: body.lng === null ? null : Number(body.lng) } : {}),
        ...(body.zoomUrl !== undefined || body.zoomMeetingId !== undefined
          ? {
              zoomUrl: normalizeZoomJoinUrl(
                body.zoomUrl !== undefined ? (body.zoomUrl as string | null) : existing.zoomUrl,
                body.zoomMeetingId !== undefined
                  ? (body.zoomMeetingId as string | null)
                  : existing.zoomMeetingId
              ),
            }
          : {}),
        ...(body.zoomMeetingId !== undefined
          ? { zoomMeetingId: (body.zoomMeetingId as string)?.trim() || null }
          : {}),
        ...(body.zoomPasscode !== undefined
          ? { zoomPasscode: (body.zoomPasscode as string)?.trim() || null }
          : {}),
        ...(body.contactNote !== undefined
          ? { contactNote: (body.contactNote as string) || null }
          : {}),
        ...(resolvedMedia
          ? {
              imageUrl: resolvedMedia.imageUrl,
              videoUrl: resolvedMedia.videoUrl,
              youtubeUrl: resolvedMedia.youtubeUrl,
            }
          : {}),
        ...(typeof body.isPaused === "boolean" ? { isPaused: body.isPaused } : {}),
        ...(body.pauseReason !== undefined
          ? { pauseReason: (body.pauseReason as string) || null }
          : {}),
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(body.confirm === true ? { lastConfirmedAt: new Date() } : {}),
        ...(typeof body.isVerified === "boolean" && (actor.role === "ADMIN" || actor.role === "SECRETARY")
          ? { isVerified: body.isVerified }
          : {}),
      },
    });

    await prisma.meetingAuditLog.create({
      data: {
        meetingId: id,
        action: body.isPaused !== undefined && body.isPaused !== existing.isPaused ? "PAUSE" : "UPDATE",
        beforeJson: JSON.stringify(existing),
        afterJson: JSON.stringify(updated),
        changedById: actor.id,
      },
    });

    const whatsappText = formatMeetingWhatsAppText(updated);
    return NextResponse.json({
      meeting: updated,
      whatsappText,
      whatsappShareUrl: buildWhatsAppShareUrl(whatsappText),
    });
  } catch {
    return NextResponse.json({ error: "Failed to update meeting." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getApprovedUser();
  if (!actor) {
    return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });
  }
  const { id } = await context.params;
  const existing = await prisma.meeting.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Meeting not found." }, { status: 404 });
  }
  if (existing.ownerId !== actor.id && actor.role !== "ADMIN" && actor.role !== "SECRETARY") {
    return NextResponse.json({ error: "Only the owner, secretary, or admin can delete." }, { status: 403 });
  }
  try {
    const updated = await prisma.meeting.update({ where: { id }, data: { isActive: false } });
    await prisma.meetingAuditLog.create({
      data: {
        meetingId: id,
        action: "UPDATE",
        beforeJson: JSON.stringify(existing),
        afterJson: JSON.stringify(updated),
        changedById: actor.id,
      },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete meeting." }, { status: 500 });
  }
}
