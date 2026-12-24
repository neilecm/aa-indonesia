import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";

async function authorize(id: string) {
  const user = await getApprovedUser();
  if (!user) return { error: NextResponse.json({ error: "Please sign in." }, { status: 401 }) };
  const contact = await prisma.helplineContact.findUnique({ where: { id } });
  if (!contact) return { error: NextResponse.json({ error: "Not found." }, { status: 404 }) };
  if (contact.ownerId !== user.id && user.role !== "ADMIN" && user.role !== "SECRETARY") {
    return { error: NextResponse.json({ error: "Only the owner can change this." }, { status: 403 }) };
  }
  return { contact, user };
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const a = await authorize(id);
  if (a.error) return a.error;
  const b = (await req.json()) as Record<string, string | boolean | undefined>;
  const contact = await prisma.helplineContact.update({
    where: { id },
    data: {
      ...(typeof b.firstName === "string" && b.firstName.trim() ? { firstName: b.firstName.trim().slice(0, 40) } : {}),
      ...(typeof b.region === "string" && b.region.trim() ? { region: b.region.trim().toLowerCase().slice(0, 40) } : {}),
      ...(typeof b.audience === "string" && ["GENERAL", "MEN", "WOMEN"].includes(b.audience)
        ? { audience: b.audience }
        : {}),
      ...(b.phone !== undefined ? { phone: String(b.phone ?? "").trim().slice(0, 30) || null } : {}),
      ...(b.email !== undefined ? { email: String(b.email ?? "").trim().slice(0, 100) || null } : {}),
      ...(typeof b.languages === "string" ? { languages: b.languages.trim().slice(0, 500) } : {}),
      ...(b.countryCode !== undefined
        ? { countryCode: typeof b.countryCode === "string" ? b.countryCode.trim().toUpperCase().slice(0, 2) || null : null }
        : {}),
      ...(b.notes !== undefined ? { notes: String(b.notes ?? "").trim().slice(0, 300) || null } : {}),
      ...(b.locationName !== undefined
        ? { locationName: String(b.locationName ?? "").trim().slice(0, 120) || null }
        : {}),
      ...(b.lat !== undefined
        ? { lat: b.lat === null || b.lat === "" ? null : Number(b.lat) }
        : {}),
      ...(b.lng !== undefined
        ? { lng: b.lng === null || b.lng === "" ? null : Number(b.lng) }
        : {}),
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
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const a = await authorize(id);
  if (a.error) return a.error;
  await prisma.helplineContact.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
