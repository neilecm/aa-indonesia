import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSecretaryOrAdmin } from "@/lib/auth";

export async function GET() {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [reports, hiddenMeetings, hiddenContacts] = await Promise.all([
    prisma.listingReport.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.meeting.findMany({
      where: { isHiddenByReport: true, isActive: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.helplineContact.findMany({
      where: { isHiddenByReport: true, isActive: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ reports, hiddenMeetings, hiddenContacts });
}

export async function PATCH(req: NextRequest) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    targetType?: "MEETING" | "CONTACT";
    targetId?: string;
    action?: "RESTORE" | "REMOVE" | "VERIFY";
  };

  if (!body.targetType || !body.targetId || !body.action) {
    return NextResponse.json({ error: "Missing parameters." }, { status: 400 });
  }

  if (body.targetType === "MEETING") {
    if (body.action === "RESTORE") {
      await prisma.meeting.update({
        where: { id: body.targetId },
        data: { isHiddenByReport: false, lastConfirmedAt: new Date() },
      });
      await prisma.listingReport.updateMany({
        where: { targetType: "MEETING", targetId: body.targetId, status: "OPEN" },
        data: { status: "DISMISSED" },
      });
    } else if (body.action === "REMOVE") {
      await prisma.meeting.update({
        where: { id: body.targetId },
        data: { isActive: false },
      });
      await prisma.listingReport.updateMany({
        where: { targetType: "MEETING", targetId: body.targetId, status: "OPEN" },
        data: { status: "RESOLVED" },
      });
    } else if (body.action === "VERIFY") {
      await prisma.meeting.update({
        where: { id: body.targetId },
        data: { isVerified: true, lastConfirmedAt: new Date() },
      });
    }
  } else {
    if (body.action === "RESTORE") {
      await prisma.helplineContact.update({
        where: { id: body.targetId },
        data: { isHiddenByReport: false, lastConfirmedAt: new Date() },
      });
      await prisma.listingReport.updateMany({
        where: { targetType: "CONTACT", targetId: body.targetId, status: "OPEN" },
        data: { status: "DISMISSED" },
      });
    } else if (body.action === "REMOVE") {
      await prisma.helplineContact.update({
        where: { id: body.targetId },
        data: { isActive: false },
      });
      await prisma.listingReport.updateMany({
        where: { targetType: "CONTACT", targetId: body.targetId, status: "OPEN" },
        data: { status: "RESOLVED" },
      });
    } else if (body.action === "VERIFY") {
      await prisma.helplineContact.update({
        where: { id: body.targetId },
        data: { isVerified: true, lastConfirmedAt: new Date() },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
