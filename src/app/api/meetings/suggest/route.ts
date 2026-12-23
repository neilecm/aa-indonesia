import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser, getSecretaryOrAdmin } from "@/lib/auth";

export async function GET() {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const suggestions = await prisma.meetingSuggestion.findMany({
    include: {
      submittedBy: { select: { id: true, displayName: true } },
      meeting: { select: { id: true, title: true, city: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ suggestions });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      meetingId?: string | null;
      proposedData?: Record<string, unknown>;
      note?: string;
    };

    if (!body.note?.trim() || !body.proposedData) {
      return NextResponse.json(
        { error: "Please include proposed meeting details and an explanation note." },
        { status: 400 }
      );
    }

    const suggestion = await prisma.meetingSuggestion.create({
      data: {
        meetingId: body.meetingId || null,
        proposedDataJson: JSON.stringify(body.proposedData),
        note: body.note.trim(),
        submittedById: user.id,
      },
    });

    return NextResponse.json({ suggestion }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit suggestion." }, { status: 500 });
  }
}
