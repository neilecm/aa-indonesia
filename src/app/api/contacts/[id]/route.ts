import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { LOCALE_COOKIE, type AppLocale } from "@/lib/community-i18n";
import { validateContactInput, validateCoordinates } from "@/lib/listing-validation";

const CONTENT_KEYS = ["firstName", "region", "phone", "email", "lat", "lng"];

async function authorize(id: string) {
  const user = await getApprovedUser();
  if (!user) return { error: NextResponse.json({ error: "Please sign in with an approved account." }, { status: 401 }) };
  const contact = await prisma.helplineContact.findUnique({ where: { id } });
  if (!contact) return { error: NextResponse.json({ error: "Contact not found." }, { status: 404 }) };
  if (contact.ownerId !== user.id && user.role !== "ADMIN" && user.role !== "SECRETARY") {
    return { error: NextResponse.json({ error: "Only the owner can change this contact." }, { status: 403 }) };
  }
  return { contact, user };
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const a = await authorize(id);
  if (a.error) return a.error;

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
    const hasContentChange = CONTENT_KEYS.some((k) => b[k] !== undefined);
    const effectiveRegion =
      b.region !== undefined
        ? String(b.region ?? "").trim().toLowerCase().slice(0, 40)
        : a.contact.region;
    const effectivePhone =
      b.phone !== undefined ? String(b.phone ?? "").trim().slice(0, 30) || null : a.contact.phone;

    if (hasContentChange) {
      const issue = validateContactInput(
        {
          firstName: b.firstName !== undefined ? b.firstName : a.contact.firstName,
          region: effectiveRegion,
          phone: effectivePhone,
          email: b.email !== undefined ? b.email : a.contact.email,
          lat: b.lat !== undefined ? b.lat : a.contact.lat,
          lng: b.lng !== undefined ? b.lng : a.contact.lng,
        },
        locale
      );
      if (issue) {
        return NextResponse.json({ error: issue.error, field: issue.field }, { status: 400 });
      }

      if (effectivePhone && (b.phone !== undefined || b.region !== undefined)) {
        const normDigits = effectivePhone.replace(/[^0-9+]/g, "");
        const others = await prisma.helplineContact.findMany({
          where: { isActive: true, region: effectiveRegion, id: { not: id } },
        });
        const dup = others.find((x) => x.phone && x.phone.replace(/[^0-9+]/g, "") === normDigits);
        if (dup) {
          return NextResponse.json(
            {
              error:
                locale === "id"
                  ? `Kontak dengan nomor telepon ini sudah terdaftar di ${effectiveRegion}. Gunakan nomor lain.`
                  : `A contact with this phone number already exists in ${effectiveRegion}. Please enter a different phone number.`,
              field: "phone",
            },
            { status: 409 }
          );
        }
      }
    }

    const coords =
      b.lat !== undefined || b.lng !== undefined
        ? validateCoordinates(
            b.lat !== undefined ? b.lat : a.contact.lat,
            b.lng !== undefined ? b.lng : a.contact.lng
          )
        : null;

    const contact = await prisma.helplineContact.update({
      where: { id },
      data: {
        ...(typeof b.firstName === "string" ? { firstName: b.firstName.trim().slice(0, 40) } : {}),
        ...(typeof b.region === "string" ? { region: effectiveRegion } : {}),
        ...(typeof b.audience === "string" && ["GENERAL", "MEN", "WOMEN"].includes(b.audience)
          ? { audience: b.audience }
          : {}),
        ...(b.phone !== undefined ? { phone: effectivePhone } : {}),
        ...(b.email !== undefined ? { email: String(b.email ?? "").trim().slice(0, 100) || null } : {}),
        ...(typeof b.languages === "string" ? { languages: b.languages.trim().slice(0, 500) } : {}),
        ...(b.countryCode !== undefined
          ? { countryCode: typeof b.countryCode === "string" ? b.countryCode.trim().toUpperCase().slice(0, 2) || null : null }
          : {}),
        ...(b.notes !== undefined ? { notes: String(b.notes ?? "").trim().slice(0, 300) || null } : {}),
        ...(b.locationName !== undefined
          ? { locationName: String(b.locationName ?? "").trim().slice(0, 120) || null }
          : {}),
        ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
        ...(typeof b.showPhonePublic === "boolean" ? { showPhonePublic: b.showPhonePublic } : {}),
        ...(typeof b.showEmailPublic === "boolean" ? { showEmailPublic: b.showEmailPublic } : {}),
        ...(typeof b.isActive === "boolean" ? { isActive: b.isActive } : {}),
        ...(b.confirm === true ? { lastConfirmedAt: new Date() } : {}),
        ...(typeof b.isVerified === "boolean" && (a.user.role === "ADMIN" || a.user.role === "SECRETARY")
          ? { isVerified: b.isVerified }
          : {}),
      },
    });
    return NextResponse.json({ contact });
  } catch (err) {
    console.error(`[PATCH /api/contacts/${id}] Unexpected error:`, err);
    return NextResponse.json(
      { error: "Server error while updating the contact. Please try again in a moment." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const a = await authorize(id);
  if (a.error) return a.error;
  try {
    await prisma.helplineContact.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(`[DELETE /api/contacts/${id}] Unexpected error:`, err);
    return NextResponse.json(
      { error: "Server error while removing the contact. Please try again in a moment." },
      { status: 500 }
    );
  }
}
