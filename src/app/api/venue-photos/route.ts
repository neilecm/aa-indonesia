import { NextRequest, NextResponse } from "next/server";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getVenuePhotos, KOI_KEMANG_SLUG } from "@/lib/venue-photos";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const venueSlug = req.nextUrl.searchParams.get("venue")?.trim() || KOI_KEMANG_SLUG;
  const photos = await getVenuePhotos(venueSlug);
  return NextResponse.json(
    { photos },
    { headers: { "Cache-Control": "no-store, must-revalidate" } }
  );
}

export async function POST(req: NextRequest) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Admin or Secretary login required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      venueSlug?: string;
      url?: string;
      caption?: string | null;
      isCover?: boolean;
    };

    const venueSlug = body.venueSlug?.trim() || KOI_KEMANG_SLUG;
    const url = typeof body.url === "string" ? body.url.trim() : "";
    if (!url || (!url.startsWith("/api/media/") && !url.startsWith("/venues/"))) {
      return NextResponse.json({ error: "Valid uploaded media URL is required." }, { status: 400 });
    }

    const caption =
      typeof body.caption === "string" && body.caption.trim()
        ? body.caption.trim().slice(0, 240)
        : null;

    const existingCount = await prisma.venuePhoto.count({ where: { venueSlug } });
    const shouldBeCover = Boolean(body.isCover) || existingCount === 0;

    if (shouldBeCover) {
      await prisma.venuePhoto.updateMany({
        where: { venueSlug },
        data: { isCover: false },
      });
    }

    const maxOrder = await prisma.venuePhoto.aggregate({
      where: { venueSlug },
      _max: { sortOrder: true },
    });

    const photo = await prisma.venuePhoto.create({
      data: {
        venueSlug,
        url,
        caption,
        isCover: shouldBeCover,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      },
    });

    return NextResponse.json({ photo }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save venue photo." }, { status: 500 });
  }
}
