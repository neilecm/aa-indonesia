import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { buildWhatsAppShareUrl, formatMeetingWhatsAppText } from "@/lib/whatsapp";
import { resolveMediaAttachments } from "@/lib/media";
import { normalizeZoomJoinUrl } from "@/lib/zoom";
import { publicListingWhere } from "@/lib/listings";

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
      return NextResponse.json({ error: "Daily limit of 5 new meetings reached." }, { status: 429 });
    }
  }

  try {
    const body = (await req.json()) as {
      title?: string;
      titleId?: string;
      city?: string;
      dayOfWeek?: number;
      time24?: string;
      timezone?: string;
      format?: "ZOOM" | "IN_PERSON" | "HYBRID";
      accessType?: "OPEN" | "CLOSED";
      venueName?: string;
      address?: string;
      entryNotes?: string;
      entryNotesId?: string;
      lat?: number | null;
      lng?: number | null;
      zoomUrl?: string;
      zoomMeetingId?: string;
      zoomPasscode?: string;
      contactNote?: string;
      imageUrl?: string;
      videoUrl?: string;
      youtubeUrl?: string;
    };

    if (!body.title || !body.city || body.dayOfWeek == null || !body.time24 || !body.format) {
      return NextResponse.json(
        { error: "Missing required meeting fields (title, city, dayOfWeek, time24, format)." },
        { status: 400 }
      );
    }

    const resolved = resolveMediaAttachments(body);
    if (resolved.error) {
      return NextResponse.json({ error: resolved.error }, { status: 400 });
    }

    const normCity = body.city.trim().toLowerCase();
    const normDay = Number(body.dayOfWeek);
    const normTime = body.time24.trim();
    const sameSlot = await prisma.meeting.findMany({
      where: { isActive: true, city: normCity, dayOfWeek: normDay, time24: normTime },
    });
    const normTitle = body.title.trim().toLowerCase();
    const normVenue = body.venueName?.trim().toLowerCase();
    const normZoomId = body.zoomMeetingId?.trim();
    const dup = sameSlot.find(
      (x) =>
        x.title.toLowerCase() === normTitle ||
        (normVenue && x.venueName?.toLowerCase() === normVenue) ||
        (normZoomId && x.zoomMeetingId === normZoomId)
    );
    if (dup) {
      return NextResponse.json(
        { error: `A similar meeting ("${dup.title}") already exists at that day and time.` },
        { status: 409 }
      );
    }

    const meeting = await prisma.meeting.create({
      data: {
        title: body.title.trim(),
        titleId: (body.titleId || body.title).trim(),
        city: normCity,
        dayOfWeek: normDay,
        time24: body.time24.trim(),
        timezone: body.timezone || "Asia/Jakarta",
        format: body.format,
        accessType: body.accessType || "OPEN",
        venueName: body.venueName?.trim() || null,
        address: body.address?.trim() || null,
        entryNotes: body.entryNotes?.trim() || null,
        entryNotesId: body.entryNotesId?.trim() || null,
        lat: body.lat ?? null,
        lng: body.lng ?? null,
        zoomUrl: normalizeZoomJoinUrl(body.zoomUrl, body.zoomMeetingId),
        zoomMeetingId: body.zoomMeetingId?.trim() || null,
        zoomPasscode: body.zoomPasscode?.trim() || null,
        contactNote: body.contactNote?.trim() || null,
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
  } catch {
    return NextResponse.json({ error: "Failed to create meeting." }, { status: 500 });
  }
}
