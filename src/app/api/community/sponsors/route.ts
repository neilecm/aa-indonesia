import { NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { sanitizeMemberProfile } from "@/lib/privacy";
import { computeSobrietyMilestones } from "@/lib/sobriety";
import { parseLanguagesList } from "@/components/CountryFlag";

export const dynamic = "force-dynamic";

export interface SponsorCardData {
  id: string;
  memberId: string | null;
  displayName: string;
  avatarUrl: string | null;
  countryCode: string | null;
  languages: string[];
  bio: string | null;
  homeGroup: string | null;
  durationLabel: string | null;
  daysSober: number | null;
  availableToSponsor: boolean;
}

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
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const [records, usersWithoutRecord] = await Promise.all([
    prisma.sobrietyRecord.findMany({
      where: { availableToSponsor: true },
      orderBy: [{ sobrietyStartDate: "asc" }, { displayName: "asc" }],
      include: { user: true },
    }),
    prisma.user.findMany({
      where: {
        status: "APPROVED",
        availableToSponsor: true,
        sobrietyRecord: null,
      },
      orderBy: { displayName: "asc" },
    }),
  ]);

  const now = new Date();
  const sponsors: SponsorCardData[] = [];
  const seenMemberIds = new Set<string>();

  for (const r of records) {
    const milestones = computeSobrietyMilestones(r.sobrietyStartDate, now);

    if (r.user) {
      if (r.user.status !== "APPROVED") continue;
      const profile = sanitizeMemberProfile(r.user, viewer, { forDirectory: true });
      if (!profile) continue;

      seenMemberIds.add(profile.id);
      sponsors.push({
        id: r.id,
        memberId: profile.id,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        countryCode: profile.countryCode,
        languages: parseLanguagesList(profile.languages),
        bio: profile.bio,
        homeGroup:
          profile.showHomeGroup || profile.isOwnProfile
            ? profile.homeGroup ?? safeHomeGroup(r.homeGroup)
            : null,
        durationLabel: milestones.durationLabel,
        daysSober: milestones.daysSober,
        availableToSponsor: true,
      });
    } else {
      sponsors.push({
        id: r.id,
        memberId: null,
        displayName: r.displayName,
        avatarUrl: null,
        countryCode: null,
        languages: [],
        bio: null,
        homeGroup: safeHomeGroup(r.homeGroup),
        durationLabel: milestones.durationLabel,
        daysSober: milestones.daysSober,
        availableToSponsor: true,
      });
    }
  }

  for (const u of usersWithoutRecord) {
    const profile = sanitizeMemberProfile(u, viewer, { forDirectory: true });
    if (!profile || seenMemberIds.has(profile.id)) continue;

    let durationLabel: string | null = null;
    let daysSober: number | null = null;
    if (profile.sobrietyDate && /^\d{4}-\d{2}-\d{2}$/.test(profile.sobrietyDate.trim())) {
      const parsed = new Date(`${profile.sobrietyDate.trim()}T00:00:00.000Z`);
      if (!Number.isNaN(parsed.getTime())) {
        const m = computeSobrietyMilestones(parsed, now);
        durationLabel = m.durationLabel;
        daysSober = m.daysSober;
      }
    }

    sponsors.push({
      id: `user-${u.id}`,
      memberId: profile.id,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      countryCode: profile.countryCode,
      languages: parseLanguagesList(profile.languages),
      bio: profile.bio,
      homeGroup: profile.homeGroup,
      durationLabel,
      daysSober,
      availableToSponsor: true,
    });
  }

  return NextResponse.json({ sponsors });
}
