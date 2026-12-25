import { prisma } from "@/lib/prisma";

export const KOI_KEMANG_SLUG = "koi-kemang";

export interface VenuePhotoItem {
  id: string;
  venueSlug: string;
  url: string;
  caption: string | null;
  isCover: boolean;
  sortOrder: number;
}

const DEFAULT_KOI_PHOTOS = [
  {
    url: "/venues/koi-kemang-1.webp",
    caption: "KOI Kemang in South Jakarta — Saturday A.A. meeting venue",
    isCover: true,
    sortOrder: 0,
  },
  {
    url: "/venues/koi-kemang-2.webp",
    caption: "Inside KOI Kemang dining and upstairs meeting access in South Jakarta",
    isCover: false,
    sortOrder: 1,
  },
];

export async function ensureKoiKemangPhotosSeeded(): Promise<void> {
  const count = await prisma.venuePhoto.count({
    where: { venueSlug: KOI_KEMANG_SLUG },
  });
  if (count > 0) return;

  await prisma.venuePhoto.createMany({
    data: DEFAULT_KOI_PHOTOS.map((p) => ({
      venueSlug: KOI_KEMANG_SLUG,
      url: p.url,
      caption: p.caption,
      isCover: p.isCover,
      sortOrder: p.sortOrder,
    })),
  });
}

export async function getVenuePhotos(
  venueSlug = KOI_KEMANG_SLUG
): Promise<VenuePhotoItem[]> {
  if (venueSlug === KOI_KEMANG_SLUG) {
    await ensureKoiKemangPhotosSeeded();
  }

  return prisma.venuePhoto.findMany({
    where: { venueSlug },
    orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      venueSlug: true,
      url: true,
      caption: true,
      isCover: true,
      sortOrder: true,
    },
  });
}
