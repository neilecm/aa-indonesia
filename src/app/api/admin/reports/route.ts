import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSecretaryOrAdmin } from "@/lib/auth";
import type { ReportStatus } from "@prisma/client";

export async function GET() {
  const admin = await getSecretaryOrAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const reports = await prisma.moderationReport.findMany({
    include: {
      reporter: { select: { id: true, displayName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ reports });
}

export async function PATCH(req: NextRequest) {
  const admin = await getSecretaryOrAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await req.json()) as {
    reportId?: string;
    status?: ReportStatus;
    hideTarget?: boolean;
    resolutionNote?: string;
  };

  if (!body.reportId || !body.status) {
    return NextResponse.json({ error: "reportId and status are required." }, { status: 400 });
  }

  const report = await prisma.moderationReport.findUnique({ where: { id: body.reportId } });
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  if (body.hideTarget) {
    switch (report.targetType) {
      case "SCRAP":
        await prisma.scrap.updateMany({ where: { id: report.targetId }, data: { hidden: true } });
        break;
      case "TOPIC":
        await prisma.forumTopic.updateMany({
          where: { id: report.targetId },
          data: { hidden: true },
        });
        break;
      case "REPLY":
        await prisma.forumReply.updateMany({
          where: { id: report.targetId },
          data: { hidden: true },
        });
        break;
      case "PHOTO":
        await prisma.albumPhoto.updateMany({
          where: { id: report.targetId },
          data: { hidden: true },
        });
        break;
      case "BOOK":
        await prisma.bookShare.updateMany({
          where: { id: report.targetId },
          data: { hidden: true },
        });
        break;
      case "GRATITUDE":
        await prisma.gratitudeNote.updateMany({
          where: { id: report.targetId },
          data: { hidden: true },
        });
        break;
      case "USER":
        await prisma.user.updateMany({
          where: { id: report.targetId },
          data: { status: "SUSPENDED" },
        });
        break;
    }
  }

  const updated = await prisma.moderationReport.update({
    where: { id: report.id },
    data: {
      status: body.status,
      resolvedById: admin.id,
      resolutionNote: body.resolutionNote?.trim() || null,
    },
  });

  return NextResponse.json({ report: updated });
}
