import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import type { ReportTargetType } from "@prisma/client";

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    targetType?: ReportTargetType;
    targetId?: string;
    reason?: string;
  };

  if (!body.targetType || !body.targetId || !body.reason?.trim()) {
    return NextResponse.json(
      { error: "Target type, target ID, and reason are required." },
      { status: 400 }
    );
  }

  const report = await prisma.moderationReport.create({
    data: {
      reporterId: user.id,
      targetType: body.targetType,
      targetId: body.targetId,
      reason: body.reason.trim(),
    },
  });

  return NextResponse.json({ report }, { status: 201 });
}
