import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { AUTO_HIDE_REPORT_THRESHOLD } from "@/lib/listings";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      targetType?: string;
      targetId?: string;
      reason?: string;
    };

    const targetType = body.targetType === "CONTACT" ? "CONTACT" : body.targetType === "MEETING" ? "MEETING" : null;
    const targetId = String(body.targetId ?? "").trim();
    const reason = String(body.reason ?? "").trim().slice(0, 300);

    if (!targetType || !targetId || reason.length < 3) {
      return NextResponse.json(
        { error: "Please select a listing and enter a brief reason." },
        { status: 400 }
      );
    }

    const user = await getApprovedUser();
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "guest";
    const reporterKey = user ? `user:${user.id}` : `ip:${forwarded}`;

    await prisma.listingReport.upsert({
      where: {
        targetType_targetId_reporterKey: { targetType, targetId, reporterKey },
      },
      update: { reason, status: "OPEN" },
      create: { targetType, targetId, reporterKey, reason, status: "OPEN" },
    });

    const openCount = await prisma.listingReport.count({
      where: { targetType, targetId, status: "OPEN" },
    });

    let autoHidden = false;
    if (openCount >= AUTO_HIDE_REPORT_THRESHOLD) {
      autoHidden = true;
      if (targetType === "MEETING") {
        await prisma.meeting.updateMany({
          where: { id: targetId },
          data: { isHiddenByReport: true },
        });
      } else {
        await prisma.helplineContact.updateMany({
          where: { id: targetId },
          data: { isHiddenByReport: true },
        });
      }
    }

    return NextResponse.json({ ok: true, openCount, autoHidden }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not submit report." }, { status: 500 });
  }
}
