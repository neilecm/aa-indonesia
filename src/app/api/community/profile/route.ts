import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { sanitizeMemberProfile } from "@/lib/privacy";
import { encryptText } from "@/lib/crypto";

export async function PATCH(req: NextRequest) {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      displayName?: string;
      avatarUrl?: string | null;
      bio?: string | null;
      whatsapp?: string | null;
      contactEmail?: string | null;
      homeGroup?: string | null;
      sobrietyDate?: string | null;
      languages?: string | null;
      countryCode?: string | null;
      locationName?: string | null;
      lat?: number | null;
      lng?: number | null;
      ghostMode?: boolean;
      showWhatsapp?: boolean;
      showEmail?: boolean;
      showHomeGroup?: boolean;
      showSobrietyDate?: boolean;
      showLanguages?: boolean;
      showCountry?: boolean;
      available12Step?: boolean;
      availableToSponsor?: boolean;
    };

    const normalizedCountry =
      body.countryCode === null || body.countryCode === ""
        ? null
        : typeof body.countryCode === "string"
        ? body.countryCode.trim().toUpperCase().slice(0, 2) || null
        : undefined;

    const normalizedLocationName =
      body.locationName === undefined
        ? undefined
        : typeof body.locationName === "string" && body.locationName.trim()
        ? body.locationName.trim().slice(0, 120)
        : null;
    const normalizedLat =
      body.lat === undefined
        ? undefined
        : typeof body.lat === "number" && Number.isFinite(body.lat) && body.lat >= -90 && body.lat <= 90
        ? body.lat
        : null;
    const normalizedLng =
      body.lng === undefined
        ? undefined
        : typeof body.lng === "number" && Number.isFinite(body.lng) && body.lng >= -180 && body.lng <= 180
        ? body.lng
        : null;

    const updated = await prisma.user.update({
      where: { id: viewer.id },
      data: {
        ...(typeof body.displayName === "string" && body.displayName.trim()
          ? { displayName: body.displayName.trim() }
          : {}),
        ...(body.avatarUrl !== undefined
          ? {
              avatarUrl:
                typeof body.avatarUrl === "string" && body.avatarUrl.startsWith("/api/media/")
                  ? body.avatarUrl
                  : null,
            }
          : {}),
        ...(body.bio !== undefined ? { bio: encryptText(body.bio) } : {}),
        ...(body.whatsapp !== undefined ? { whatsapp: encryptText(body.whatsapp) } : {}),
        ...(body.contactEmail !== undefined
          ? { contactEmail: encryptText(body.contactEmail) }
          : {}),
        ...(body.homeGroup !== undefined ? { homeGroup: encryptText(body.homeGroup) } : {}),
        ...(body.sobrietyDate !== undefined
          ? { sobrietyDate: encryptText(body.sobrietyDate) }
          : {}),
        ...(body.languages !== undefined ? { languages: encryptText(body.languages) } : {}),
        ...(normalizedCountry !== undefined ? { countryCode: normalizedCountry } : {}),
        ...(normalizedLocationName !== undefined ? { locationName: normalizedLocationName } : {}),
        ...(normalizedLat !== undefined ? { lat: normalizedLat } : {}),
        ...(normalizedLng !== undefined ? { lng: normalizedLng } : {}),
        ...(typeof body.ghostMode === "boolean" ? { ghostMode: body.ghostMode } : {}),
        ...(typeof body.showWhatsapp === "boolean" ? { showWhatsapp: body.showWhatsapp } : {}),
        ...(typeof body.showEmail === "boolean" ? { showEmail: body.showEmail } : {}),
        ...(typeof body.showHomeGroup === "boolean" ? { showHomeGroup: body.showHomeGroup } : {}),
        ...(typeof body.showSobrietyDate === "boolean"
          ? { showSobrietyDate: body.showSobrietyDate }
          : {}),
        ...(typeof body.showLanguages === "boolean" ? { showLanguages: body.showLanguages } : {}),
        ...(typeof body.showCountry === "boolean" ? { showCountry: body.showCountry } : {}),
        ...(typeof body.available12Step === "boolean"
          ? { available12Step: body.available12Step }
          : {}),
        ...(typeof body.availableToSponsor === "boolean"
          ? { availableToSponsor: body.availableToSponsor }
          : {}),
      },
    });

    const { decryptText } = await import("@/lib/crypto");
    const decryptedSobriety = updated.sobrietyDate ? decryptText(updated.sobrietyDate) : null;
    const decryptedHomeGroup = updated.homeGroup ? decryptText(updated.homeGroup) : null;
    const cleanHomeGroup =
      decryptedHomeGroup && !decryptedHomeGroup.startsWith("enc:v1:")
        ? decryptedHomeGroup
        : null;
    const rawDate =
      (typeof body.sobrietyDate === "string" && body.sobrietyDate.trim()) ||
      (decryptedSobriety && !decryptedSobriety.startsWith("enc:v1:") ? decryptedSobriety.trim() : "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      const parsedDate = new Date(`${rawDate}T00:00:00.000Z`);
      if (!Number.isNaN(parsedDate.getTime())) {
        await prisma.sobrietyRecord.upsert({
          where: { userId: updated.id },
          update: {
            displayName: updated.displayName,
            sobrietyStartDate: parsedDate,
            availableToSponsor: updated.availableToSponsor,
            homeGroup: cleanHomeGroup,
          },
          create: {
            userId: updated.id,
            displayName: updated.displayName,
            sobrietyStartDate: parsedDate,
            availableToSponsor: updated.availableToSponsor,
            homeGroup: cleanHomeGroup,
          },
        });
      }
    } else if (typeof body.availableToSponsor === "boolean" || typeof body.displayName === "string") {
      await prisma.sobrietyRecord.updateMany({
        where: { userId: updated.id },
        data: {
          displayName: updated.displayName,
          availableToSponsor: updated.availableToSponsor,
          ...(body.homeGroup !== undefined ? { homeGroup: cleanHomeGroup } : {}),
        },
      });
    }

    return NextResponse.json({
      profile: sanitizeMemberProfile(updated, updated),
    });
  } catch {
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
