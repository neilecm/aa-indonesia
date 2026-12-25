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

  const [rows, usersWithoutRecord] = await Promise.all([
    prisma.sobrietyRecord.findMany({
      orderBy: [{ sobrietyStartDate: "asc" }, { displayName: "asc" }],
      select: {
        id: true,
        displayName: true,
        sobrietyStartDate: true,
        availableToSponsor: true,
        homeGroup: true,
      },
    }),
    prisma.user.findMany({
      where: {
        status: "APPROVED",
        availableToSponsor: true,
        sobrietyRecord: null,
      },
      orderBy: { displayName: "asc" },
      select: {
        id: true,
        displayName: true,
        homeGroup: true,
        showHomeGroup: true,
      },
    }),
  ]);

  const now = new Date();
  const records = rows.map((r) => ({
    id: r.id,
    displayName: r.displayName,
    availableToSponsor: r.availableToSponsor,
    homeGroup: safeHomeGroup(r.homeGroup),
    ...computeSobrietyMilestones(r.sobrietyStartDate, now),
  }));

  const userSponsors = usersWithoutRecord.map((u) => ({
    id: `user-${u.id}`,
    displayName: u.displayName,
    availableToSponsor: true,
    homeGroup: u.showHomeGroup ? safeHomeGroup(u.homeGroup) : null,
    durationLabel: null,
    daysSober: null,
  }));

  return NextResponse.json({ records, userSponsors });
}
