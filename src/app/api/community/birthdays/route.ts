import { NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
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
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const rows = await prisma.sobrietyRecord.findMany({
    orderBy: [{ sobrietyStartDate: "asc" }, { displayName: "asc" }],
    select: {
      id: true,
      displayName: true,
      sobrietyStartDate: true,
      availableToSponsor: true,
      homeGroup: true,
    },
  });

  const now = new Date();
  const records = rows.map((r) => ({
    id: r.id,
    displayName: r.displayName,
    availableToSponsor: r.availableToSponsor,
    homeGroup: safeHomeGroup(r.homeGroup),
    ...computeSobrietyMilestones(r.sobrietyStartDate, now),
  }));

  return NextResponse.json({ records });
}
