import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { buildWhatsAppShareUrl, formatMeetingWhatsAppText } from "@/lib/whatsapp";
import { resolveMediaAttachments } from "@/lib/media";
import { normalizeZoomJoinUrl } from "@/lib/zoom";
import { publicListingWhere } from "@/lib/listings";
import { LOCALE_COOKIE } from "@/lib/community-i18n";
import {
  validateCoordinates,
  validateMeetingInput,
  type AccessTypeValue,
  type MeetingFormatValue,
} from "@/lib/listing-validation";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city");
  const day = searchParams.get("day");
  const format = searchParams.get("format");

  const isMine = searchParams.get("mine") === "1";
  let ownerFilter: Record<string, unknown> = publicListingWhere();
  if (isMine) {
    const me = await getApprovedUser();
    if (!me) return NextResponse.json({ meetings: [] });
    ownerFilter = { ownerId: me.id, isActive: true };
  }

  const meetings = await prisma.meeting.findMany({
    where: {
      ...ownerFilter,
      ...(city && city !== "all" ? { city } : {}),
      ...(day !== null && day !== "all" && !Number.isNaN(Number(day))
        ? { dayOfWeek: Number(day) }
        : {}),
      ...(format && format !== "all" ? { format: format as "ZOOM" | "IN_PERSON" | "HYBRID" } : {}),
    },
    orderBy: [{ dayOfWeek: "asc" }, { time24: "asc" }],
  });

  return NextResponse.json({ meetings });
}

export async function POST(req: NextRequest) {
  const actor = await getApprovedUser();
  if (!actor) {
    return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });
  }
  if (actor.role === "MEMBER") {
    const recent = await prisma.meeting.count({
      where: { ownerId: actor.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
    });
    if (recent >= 5) {
      return NextResponse.json(
        { error: "You have reached the daily limit of 5 new meetings. Please try again tomorrow." },
        { status: 429 }
      );
    }
  }

  const locale = req.cookies.get(LOCALE_COOKIE)?.value === "id" ? "id" : "en";

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request data. Please refresh the page and submit the form again." },
      { status: 400 }
    );
  }

  const hasUploadedMedia =
    (typeof body.imageUrl === "string" && body.imageUrl.startsWith("/api/media/")) ||
    (typeof body.videoUrl === "string" && body.videoUrl.startsWith("/api/media/"));

  const issue = validateMeetingInput(
    {
      title: body.title,
      city: body.city,
      dayOfWeek: body.dayOfWeek,
      time24: body.time24,
      format: body.format,
      accessType: body.accessType,
      venueName: body.venueName,
      address: body.address,
      lat: body.lat,
      lng: body.lng,
      zoomUrl: body.zoomUrl,
      zoomMeetingId: body.zoomMeetingId,
      mediaUrl: hasUploadedMedia ? undefined : body.youtubeUrl ?? body.imageUrl ?? body.videoUrl,
    },
    locale
  );
  if (issue) {
    return NextResponse.json({ error: issue.error, field: issue.field }, { status: 400 });
  }

  const resolved = resolveMediaAttachments({
    imageUrl: typeof body.imageUrl === "string" ? body.imageUrl : undefined,
    videoUrl: typeof body.videoUrl === "string" ? body.videoUrl : undefined,
    youtubeUrl: typeof body.youtubeUrl === "string" ? body.youtubeUrl : undefined,
  });
  if (resolved.error) {
    return NextResponse.json({ error: resolved.error, field: "mediaUrl" }, { status: 400 });
  }

  const title = String(body.title).trim();
  const titleId = typeof body.titleId === "string" && body.titleId.trim() ? body.titleId.trim() : title;
  const normCity = String(body.city).trim().toLowerCase();
  const normDay = Number(body.dayOfWeek);
  const normTime = String(body.time24).trim();
  const format = String(body.format).trim() as MeetingFormatValue;
  const accessType = (
    body.accessType === undefined || body.accessType === null || body.accessType === ""
      ? "OPEN"
      : String(body.accessType).trim()
  ) as AccessTypeValue;
  const venueName = typeof body.venueName === "string" ? body.venueName.trim() || null : null;
  const address = typeof body.address === "string" ? body.address.trim() || null : null;
  const entryNotes = typeof body.entryNotes === "string" ? body.entryNotes.trim() || null : null;
  const entryNotesId =
    typeof body.entryNotesId === "string" ? body.entryNotesId.trim() || null : null;
  const contactNote = typeof body.contactNote === "string" ? body.contactNote.trim() || null : null;
  const zoomUrlRaw = typeof body.zoomUrl === "string" ? body.zoomUrl : null;
  const zoomMeetingId =
    typeof body.zoomMeetingId === "string" ? body.zoomMeetingId.trim() || null : null;
  const zoomPasscode =
    typeof body.zoomPasscode === "string" ? body.zoomPasscode.trim() || null : null;
  const coords = validateCoordinates(body.lat, body.lng);

  try {
    const sameSlot = await prisma.meeting.findMany({
      where: { isActive: true, city: normCity, dayOfWeek: normDay, time24: normTime },
    });
    const normTitle = title.toLowerCase();
    const normVenue = venueName?.toLowerCase();
    const dup = sameSlot.find(
      (x) =>
        x.title.toLowerCase() === normTitle ||
        (normVenue && x.venueName?.toLowerCase() === normVenue) ||
        (zoomMeetingId && x.zoomMeetingId === zoomMeetingId)
    );
    if (dup) {
      return NextResponse.json(
        {
          error: `A similar meeting ("${dup.title}") already exists in this city at the same day and time. Edit the existing listing or change the name, time, or venue.`,
          field: "title",
        },
        { status: 409 }
      );
    }

    const meeting = await prisma.meeting.create({
      data: {
        title,
        titleId,
        city: normCity,
        dayOfWeek: normDay,
        time24: normTime,
        timezone: typeof body.timezone === "string" && body.timezone.trim() ? body.timezone.trim() : "Asia/Jakarta",
        format,
        accessType,
        venueName,
        address,
        entryNotes,
        entryNotesId,
        lat: coords.lat,
        lng: coords.lng,
        zoomUrl: normalizeZoomJoinUrl(zoomUrlRaw, zoomMeetingId),
        zoomMeetingId,
        zoomPasscode,
        contactNote,
        imageUrl: resolved.imageUrl,
        videoUrl: resolved.videoUrl,
        youtubeUrl: resolved.youtubeUrl,
        ownerId: actor.id,
      },
    });

    await prisma.meetingAuditLog.create({
      data: {
        meetingId: meeting.id,
        action: "CREATE",
        beforeJson: null,
        afterJson: JSON.stringify(meeting),
        changedById: actor.id,
      },
    });

    const whatsappText = formatMeetingWhatsAppText(meeting);
    return NextResponse.json(
      {
        meeting,
        whatsappText,
        whatsappShareUrl: buildWhatsAppShareUrl(whatsappText),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/meetings]", err);
    return NextResponse.json(
      { error: "Unable to save this meeting right now due to a server database error. Please try again in a moment." },
      { status: 500 }
    );
  }
}
