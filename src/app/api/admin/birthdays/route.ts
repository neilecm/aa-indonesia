import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { logAdminAction } from "@/lib/admin-audit";
import { decryptText } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { computeSobrietyMilestones } from "@/lib/sobriety";

export const dynamic = "force-dynamic";

function safeHomeGroup(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("enc:v1:")) return trimmed;
  const plain = decryptText(trimmed);
  if (!plain || plain.startsWith("enc:v1:")) return null;
  return plain;
}

export async function GET() {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const rows = await prisma.sobrietyRecord.findMany({
    orderBy: [{ sobrietyStartDate: "asc" }, { displayName: "asc" }],
  });

  const now = new Date();
  const records = rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    displayName: r.displayName,
    availableToSponsor: r.availableToSponsor,
    homeGroup: safeHomeGroup(r.homeGroup),
    notes: r.notes ?? null,
    ...computeSobrietyMilestones(r.sobrietyStartDate, now),
  }));

  return NextResponse.json({ records });
}

export async function POST(req: NextRequest) {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await req.json()) as {
    displayName?: string;
    sobrietyStartDate?: string;
    availableToSponsor?: boolean;
    homeGroup?: string | null;
    notes?: string | null;
  };

  const displayName = body.displayName?.trim() ?? "";
  const dateStr = body.sobrietyStartDate?.trim() ?? "";
  if (displayName.length < 2) {
    return NextResponse.json({ error: "Display name is required (at least 2 characters)." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return NextResponse.json({ error: "Valid sobriety date (YYYY-MM-DD) is required." }, { status: 400 });
  }

  const parsedDate = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: "Invalid sobriety date." }, { status: 400 });
  }

  const record = await prisma.sobrietyRecord.create({
    data: {
      displayName,
      sobrietyStartDate: parsedDate,
      availableToSponsor: Boolean(body.availableToSponsor),
      homeGroup: body.homeGroup?.trim() || null,
      notes: body.notes?.trim() || null,
    },
  });

  await logAdminAction(admin.id, admin.displayName, `Added sobriety record: ${record.displayName} (${dateStr})`);
  return NextResponse.json({ record }, { status: 201 });
}
