import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { publicListingWhere } from "@/lib/listings";

export async function GET(req: NextRequest) {
  const mine = new URL(req.url).searchParams.get("mine") === "1";
  const viewer = await getApprovedUser();
  if (mine && !viewer) return NextResponse.json({ contacts: [] });

  const contacts = await prisma.helplineContact.findMany({
    where: mine && viewer ? { isActive: true, ownerId: viewer.id } : publicListingWhere(),
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const masked = contacts.map((c) => {
    const canSeeAll = Boolean(viewer);
    return {
      ...c,
      phone: canSeeAll || c.showPhonePublic ? c.phone : null,
      email: canSeeAll || c.showEmailPublic ? c.email : null,
      phoneHiddenForGuests: !canSeeAll && !c.showPhonePublic && Boolean(c.phone),
      emailHiddenForGuests: !canSeeAll && !c.showEmailPublic && Boolean(c.email),
    };
  });

  return NextResponse.json({ contacts: masked });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json()) as Record<string, string | boolean | undefined>;
  const firstName = String(b.firstName ?? "").trim().slice(0, 40);
  const region = String(b.region ?? "").trim().toLowerCase().slice(0, 40);
  const audience = ["GENERAL", "MEN", "WOMEN"].includes(String(b.audience)) ? String(b.audience) : "GENERAL";
  const phone = String(b.phone ?? "").trim().slice(0, 30) || null;
  const email = String(b.email ?? "").trim().slice(0, 100) || null;
  if (!firstName || !region || (!phone && !email)) {
    return NextResponse.json({ error: "First name, region and a phone or email are required." }, { status: 400 });
  }
  if (user.role === "MEMBER") {
    const recent = await prisma.helplineContact.count({
      where: { ownerId: user.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
    });
    if (recent >= 5) return NextResponse.json({ error: "Daily limit reached." }, { status: 429 });
  }

  if (phone) {
    const normDigits = phone.replace(/[^0-9+]/g, "");
    const existing = await prisma.helplineContact.findMany({
      where: { isActive: true, region },
    });
    const dup = existing.find((x) => x.phone && x.phone.replace(/[^0-9+]/g, "") === normDigits);
    if (dup) {
      return NextResponse.json(
        { error: `A contact with this phone number already exists in ${region}.` },
        { status: 409 }
      );
    }
  }

  const contact = await prisma.helplineContact.create({
    data: {
      firstName,
      region,
      audience,
      phone,
      email,
      languages: String(b.languages ?? "English").trim().slice(0, 500) || "English",
      countryCode: typeof b.countryCode === "string" ? b.countryCode.trim().toUpperCase().slice(0, 2) || null : null,
      isWhatsapp: b.isWhatsapp !== false,
      showPhonePublic: b.showPhonePublic !== false,
      showEmailPublic: b.showEmailPublic !== false,
      notes: String(b.notes ?? "").trim().slice(0, 300) || null,
      locationName: String(b.locationName ?? "").trim().slice(0, 120) || null,
      lat: b.lat != null && b.lat !== "" && Number.isFinite(Number(b.lat)) ? Number(b.lat) : null,
      lng: b.lng != null && b.lng !== "" && Number.isFinite(Number(b.lng)) ? Number(b.lng) : null,
      ownerId: user.id,
      sortOrder: 100,
    },
  });
  return NextResponse.json({ contact }, { status: 201 });
}
