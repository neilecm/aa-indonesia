import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { buildWhatsAppShareUrl, formatMeetingWhatsAppText } from "@/lib/whatsapp";
import { resolveMediaAttachments } from "@/lib/media";
import { normalizeZoomJoinUrl } from "@/lib/zoom";
import { LOCALE_COOKIE, type AppLocale } from "@/lib/community-i18n";
import {
  validateCoordinates,
  validateMeetingInput,
  type AccessTypeValue,
  type MeetingFormatValue,
} from "@/lib/listing-validation";

const CONTENT_KEYS = [
  "title",
  "city",
  "dayOfWeek",
  "time24",
  "format",
  "accessType",
  "venueName",
  "address",
  "lat",
  "lng",
  "zoomUrl",
  "zoomMeetingId",
  "imageUrl",
  "videoUrl",
  "youtubeUrl",
];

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

  const locale: AppLocale = req.cookies.get(LOCALE_COOKIE)?.value === "id" ? "id" : "en";

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request data. Please check your inputs and try again." },
      { status: 400 }
    );
  }

  try {
    const hasContentChange = CONTENT_KEYS.some((k) => body[k] !== undefined);
    const hasMediaField =
      body.imageUrl !== undefined || body.videoUrl !== undefined || body.youtubeUrl !== undefined;

    if (hasContentChange) {
      const nextImage =
        body.imageUrl !== undefined
          ? (body.imageUrl as string | null)
          : existing.imageUrl;
      const nextVideo =
        body.videoUrl !== undefined
          ? (body.videoUrl as string | null)
          : existing.videoUrl;
      const nextYoutube =
        body.youtubeUrl !== undefined
          ? (body.youtubeUrl as string | null)
          : existing.youtubeUrl;
      const hasUploaded =
        Boolean(typeof nextImage === "string" && nextImage.startsWith("/api/media/")) ||
        Boolean(typeof nextVideo === "string" && nextVideo.startsWith("/api/media/"));

      const issue = validateMeetingInput(
        {
          title: body.title !== undefined ? body.title : existing.title,
          city: body.city !== undefined ? body.city : existing.city,
          dayOfWeek: body.dayOfWeek !== undefined ? body.dayOfWeek : existing.dayOfWeek,
          time24: body.time24 !== undefined ? body.time24 : existing.time24,
          format: body.format !== undefined ? body.format : existing.format,
          accessType: body.accessType !== undefined ? body.accessType : existing.accessType,
          venueName: body.venueName !== undefined ? body.venueName : existing.venueName,
          address: body.address !== undefined ? body.address : existing.address,
          lat: body.lat !== undefined ? body.lat : existing.lat,
          lng: body.lng !== undefined ? body.lng : existing.lng,
          zoomUrl: body.zoomUrl !== undefined ? body.zoomUrl : existing.zoomUrl,
          zoomMeetingId:
            body.zoomMeetingId !== undefined ? body.zoomMeetingId : existing.zoomMeetingId,
          mediaUrl: hasUploaded ? undefined : nextYoutube ?? nextImage ?? nextVideo ?? undefined,
        },
        locale
      );
      if (issue) {
        return NextResponse.json({ error: issue.error, field: issue.field }, { status: 400 });
      }
    }

    const resolvedMedia = hasMediaField
      ? resolveMediaAttachments({
          imageUrl: (body.imageUrl as string | null | undefined) ?? undefined,
          videoUrl: (body.videoUrl as string | null | undefined) ?? undefined,
          youtubeUrl: (body.youtubeUrl as string | null | undefined) ?? undefined,
        })
      : null;
    if (resolvedMedia?.error) {
      return NextResponse.json({ error: resolvedMedia.error, field: "mediaUrl" }, { status: 400 });
    }

    const coords =
      body.lat !== undefined || body.lng !== undefined
        ? validateCoordinates(
            body.lat !== undefined ? body.lat : existing.lat,
            body.lng !== undefined ? body.lng : existing.lng
          )
        : null;
    if (coords && !coords.valid) {
      return NextResponse.json(
        { error: "Please provide valid Latitude and Longitude coordinates, or clear both.", field: "location" },
        { status: 400 }
      );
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
          ? { format: body.format.trim() as MeetingFormatValue }
          : {}),
        ...(typeof body.accessType === "string"
          ? { accessType: body.accessType.trim() as AccessTypeValue }
          : {}),
        ...(body.venueName !== undefined
          ? { venueName: typeof body.venueName === "string" ? body.venueName.trim() || null : null }
          : {}),
        ...(body.address !== undefined
          ? { address: typeof body.address === "string" ? body.address.trim() || null : null }
          : {}),
        ...(body.entryNotes !== undefined
          ? { entryNotes: typeof body.entryNotes === "string" ? body.entryNotes.trim() || null : null }
          : {}),
        ...(body.entryNotesId !== undefined
          ? { entryNotesId: typeof body.entryNotesId === "string" ? body.entryNotesId.trim() || null : null }
          : {}),
        ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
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
          ? { contactNote: typeof body.contactNote === "string" ? body.contactNote.trim() || null : null }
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
  } catch (err) {
    console.error(`[PATCH /api/meetings/${id}] Unexpected error:`, err);
    return NextResponse.json(
      { error: "Server error while updating the meeting. Please try again in a moment." },
      { status: 500 }
    );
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
  } catch (err) {
    console.error(`[DELETE /api/meetings/${id}] Unexpected error:`, err);
    return NextResponse.json(
      { error: "Server error while removing the meeting. Please try again in a moment." },
      { status: 500 }
    );
  }
}
