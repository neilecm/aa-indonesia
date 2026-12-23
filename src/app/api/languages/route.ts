import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { COMMON_LANGUAGES } from "@/components/CountryFlag";

function slugifyLanguage(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

async function ensureDefaultLanguages() {
  const count = await prisma.spokenLanguage.count();
  if (count > 0) return;
  for (const name of COMMON_LANGUAGES) {
    const slug = slugifyLanguage(name);
    if (!slug) continue;
    await prisma.spokenLanguage.upsert({
      where: { slug },
      update: {},
      create: { slug, name },
    });
  }
}

export async function GET(req: NextRequest) {
  await ensureDefaultLanguages();
  const withCounts = req.nextUrl.searchParams.get("withCounts") === "1";
  const languages = await prisma.spokenLanguage.findMany({
    orderBy: { name: "asc" },
  });
  if (!withCounts) {
    return NextResponse.json({ languages });
  }
  const [users, contacts] = await Promise.all([
    prisma.user.findMany({ select: { languages: true } }),
    prisma.helplineContact.findMany({ select: { languages: true } }),
  ]);
  const counts = new Map<string, number>();
  for (const row of [...users, ...contacts]) {
    if (!row.languages) continue;
    for (const part of row.languages.split(",")) {
      const key = part.trim().toLowerCase();
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return NextResponse.json({
    languages: languages.map((l) => ({
      ...l,
      count: counts.get(l.name.toLowerCase()) ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  await ensureDefaultLanguages();
  const body = (await req.json()) as { name?: string };
  const collapsed = (body.name ?? "").trim().replace(/\s+/g, " ");
  if (collapsed.length < 2 || collapsed.length > 40) {
    return NextResponse.json(
      { error: "Language name must be between 2 and 40 characters." },
      { status: 400 }
    );
  }
  if (/^e2elang/i.test(collapsed) || /\d/.test(collapsed) || !/^[\p{L}\s'()-]+$/u.test(collapsed)) {
    return NextResponse.json(
      { error: "Please enter a valid language name (letters only, no numbers)." },
      { status: 400 }
    );
  }

  const name = collapsed
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
  const slug = slugifyLanguage(name);
  if (!slug) {
    return NextResponse.json({ error: "Please enter a valid language name." }, { status: 400 });
  }

  const existing = await prisma.spokenLanguage.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ language: existing, existed: true });
  }

  const language = await prisma.spokenLanguage.create({
    data: { slug, name, createdById: user.id },
  });
  return NextResponse.json({ language }, { status: 201 });
}
