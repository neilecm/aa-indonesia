import { NextRequest, NextResponse } from "next/server";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { createTeamsMeetingViaApi, isTeamsApiConfigured } from "@/lib/teams";

export async function GET() {
  return NextResponse.json({ configured: await isTeamsApiConfigured() });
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
  };

  if (!body.topic?.trim()) {
    return NextResponse.json({ error: "Meeting topic is required." }, { status: 400 });
  }

  const result = await createTeamsMeetingViaApi({
    topic: body.topic.trim(),
    startTimeIso: body.startTimeIso,
    durationMinutes: body.durationMinutes,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result, { status: 201 });
}
