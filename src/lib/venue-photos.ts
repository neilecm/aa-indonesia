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

export const DEFAULT_KOI_PHOTOS = [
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
  {
    url: "/venues/koi-kemang-3.webp",
    caption: "KOI Kemang restaurant & gallery exterior on Jl. Kemang Raya",
    isCover: false,
    sortOrder: 2,
  },
  {
    url: "/venues/koi-kemang-4.webp",
    caption: "Main dining room & warm interior seating",
    isCover: false,
    sortOrder: 3,
  },
  {
    url: "/venues/koi-kemang-5.webp",
    caption: "Bright daytime seating area & fellowship space",
    isCover: false,
    sortOrder: 4,
  },
  {
    url: "/venues/koi-kemang-6.webp",
    caption: "Courtyard & lush garden seating",
    isCover: false,
    sortOrder: 5,
  },
  {
    url: "/venues/koi-kemang-7.webp",
    caption: "Second-floor meeting room & quiet lounge area",
    isCover: false,
    sortOrder: 6,
  },
  {
    url: "/venues/koi-kemang-8.webp",
    caption: "KOI Kemang art & gallery decor",
    isCover: false,
    sortOrder: 7,
  },
  {
    url: "/venues/koi-kemang-9.webp",
    caption: "Coffee & refreshment bar downstairs",
    isCover: false,
    sortOrder: 8,
  },
  {
    url: "/venues/koi-kemang-10.webp",
    caption: "Upstairs dining & meeting access",
    isCover: false,
    sortOrder: 9,
  },
  {
    url: "/venues/koi-kemang-11.webp",
    caption: "Evening ambiance at KOI Kemang",
    isCover: false,
    sortOrder: 10,
  },
  {
    url: "/venues/koi-kemang-12.webp",
    caption: "Outdoor terrace & entrance walkway",
    isCover: false,
    sortOrder: 11,
  },
];

const SEEDED_SETTING_KEY = `VENUE_SEEDED_${KOI_KEMANG_SLUG}`;

export async function ensureKoiKemangPhotosSeeded(): Promise<void> {
  const alreadySeeded = await prisma.siteSetting.findUnique({
    where: { key: SEEDED_SETTING_KEY },
    select: { key: true },
  });
  if (alreadySeeded) return;

  const existing = await prisma.venuePhoto.findMany({
    where: { venueSlug: KOI_KEMANG_SLUG },
    select: { url: true, isCover: true },
  });

  const existingUrls = new Set(existing.map((e) => e.url));
  const hasCover = existing.some((e) => e.isCover);

  const missing = DEFAULT_KOI_PHOTOS.filter((p) => !existingUrls.has(p.url));
  if (missing.length > 0) {
    await prisma.venuePhoto.createMany({
      data: missing.map((p) => ({
        venueSlug: KOI_KEMANG_SLUG,
        url: p.url,
        caption: p.caption,
        isCover: !hasCover && p.isCover,
        sortOrder: p.sortOrder,
      })),
    });
  }

  await prisma.siteSetting.upsert({
    where: { key: SEEDED_SETTING_KEY },
    update: { value: "1" },
    create: { key: SEEDED_SETTING_KEY, value: "1" },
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
