import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { publicListingWhere } from "@/lib/listings";
import { LOCALE_COOKIE, type AppLocale } from "@/lib/community-i18n";
import { validateContactInput, validateCoordinates } from "@/lib/listing-validation";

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
  if (!user) return NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 });

  const locale: AppLocale = req.cookies.get(LOCALE_COOKIE)?.value === "id" ? "id" : "en";

  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request data. Please check your inputs and try again." },
      { status: 400 }
    );
  }

  try {
    const issue = validateContactInput(
      {
        firstName: b.firstName,
        region: b.region,
        phone: b.phone,
        email: b.email,
        lat: b.lat,
        lng: b.lng,
      },
      locale
    );
    if (issue) {
      return NextResponse.json({ error: issue.error, field: issue.field }, { status: 400 });
    }

    const firstName = String(b.firstName ?? "").trim().slice(0, 40);
    const region = String(b.region ?? "").trim().toLowerCase().slice(0, 40);
    const audience = ["GENERAL", "MEN", "WOMEN"].includes(String(b.audience)) ? String(b.audience) : "GENERAL";
    const phone = String(b.phone ?? "").trim().slice(0, 30) || null;
    const email = String(b.email ?? "").trim().slice(0, 100) || null;

    if (user.role === "MEMBER") {
      const recent = await prisma.helplineContact.count({
        where: { ownerId: user.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
      });
      if (recent >= 5) {
        return NextResponse.json(
          { error: "Daily limit of 5 new contacts reached. Please try again tomorrow." },
          { status: 429 }
        );
      }
    }

    if (phone) {
      const normDigits = phone.replace(/[^0-9+]/g, "");
      const existing = await prisma.helplineContact.findMany({
        where: { isActive: true, region },
      });
      const dup = existing.find((x) => x.phone && x.phone.replace(/[^0-9+]/g, "") === normDigits);
      if (dup) {
        return NextResponse.json(
          {
            error:
              locale === "id"
                ? `Kontak dengan nomor telepon ini sudah terdaftar di ${region}. Sunting daftar yang sudah ada di bawah atau gunakan nomor lain.`
                : `A contact with this phone number already exists in ${region}. Edit your existing listing below or enter a different phone number.`,
            field: "phone",
          },
          { status: 409 }
        );
      }
    }

    const coords = validateCoordinates(b.lat, b.lng);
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
        lat: coords.lat,
        lng: coords.lng,
        ownerId: user.id,
        sortOrder: 100,
      },
    });
    return NextResponse.json({ contact }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/contacts] Unexpected error:", err);
    return NextResponse.json(
      { error: "Server error while saving the contact. Please try again in a moment." },
      { status: 500 }
    );
  }
}
