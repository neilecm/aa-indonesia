import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { slugifyRegion } from "@/lib/regions";
import { LOCALE_COOKIE, type AppLocale } from "@/lib/community-i18n";
import { validateRegionName } from "@/lib/listing-validation";

const BUILTIN = ["jakarta", "tangerang", "surabaya", "jakarta-alanon", "bali-alanon"];

export async function GET(req: NextRequest) {
  const withCounts = req.nextUrl.searchParams.get("withCounts") === "1";
  const regions = await prisma.region.findMany({ orderBy: { name: "asc" } });
  if (!withCounts) {
    return NextResponse.json({ regions, builtin: BUILTIN });
  }
  const [meetings, contacts] = await Promise.all([
    prisma.meeting.findMany({ where: { isActive: true }, select: { city: true } }),
    prisma.helplineContact.findMany({ where: { isActive: true }, select: { region: true } }),
  ]);
  const counts = new Map<string, number>();
  for (const m of meetings) {
    const k = m.city.trim().toLowerCase();
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  for (const c of contacts) {
    const k = c.region.trim().toLowerCase();
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return NextResponse.json({
    regions: regions.map((r) => ({
      ...r,
      isBuiltIn: BUILTIN.includes(r.slug),
      count: counts.get(r.slug.toLowerCase()) ?? counts.get(r.name.toLowerCase()) ?? 0,
    })),
    builtin: BUILTIN,
  });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const locale: AppLocale = req.cookies.get(LOCALE_COOKIE)?.value === "id" ? "id" : "en";

  let body: { name?: string };
  try {
    body = (await req.json()) as { name?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request data. Please enter a hometown name and try again.", field: "newRegion" },
      { status: 400 }
    );
  }

  try {
    const issue = validateRegionName(body.name, locale);
    if (issue) {
      return NextResponse.json({ error: issue.error, field: issue.field }, { status: 400 });
    }

    const name = (body.name ?? "").trim().slice(0, 60);
    const slug = slugifyRegion(name);

    const recent = await prisma.region.count({
      where: { createdById: user.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
    });
    if (recent >= 5) {
      return NextResponse.json(
        { error: "Daily limit of 5 new hometowns reached. You can still select existing hometowns below.", field: "newRegion" },
        { status: 429 }
      );
    }

    const existing = await prisma.region.findUnique({ where: { slug } });
    if (existing) return NextResponse.json({ region: existing, existed: true });
    const region = await prisma.region.create({ data: { slug, name, createdById: user.id } });
    return NextResponse.json({ region }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/regions] Unexpected error:", err);
    return NextResponse.json(
      { error: "Server error while saving hometown. Please try again in a moment." },
      { status: 500 }
    );
  }
}
