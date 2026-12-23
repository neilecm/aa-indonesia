import { NextRequest, NextResponse } from "next/server";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { createZoomMeetingViaApi, isZoomApiConfigured } from "@/lib/zoom-server";

export async function GET() {
  return NextResponse.json({ configured: await isZoomApiConfigured() });
}

export async function POST(req: NextRequest) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    topic?: string;
    startTimeIso?: string;
    durationMinutes?: number;
    timezone?: string;
  };

  if (!body.topic?.trim()) {
    return NextResponse.json({ error: "Meeting topic is required." }, { status: 400 });
  }

  const result = await createZoomMeetingViaApi({
    topic: body.topic.trim(),
    startTimeIso: body.startTimeIso,
    durationMinutes: body.durationMinutes,
    timezone: body.timezone,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result, { status: 201 });
}
