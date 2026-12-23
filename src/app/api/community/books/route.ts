import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { resolveMediaAttachments } from "@/lib/media";

const DEFAULT_BOOK_CATEGORIES = [
  "A.A. Core Literature",
  "Practical Recovery",
  "Spirituality & Mindfulness",
  "Biography / Memoir",
];

function slugifyCategory(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "general"
  );
}

async function ensureBookCategory(rawName: string) {
  const cleanName = rawName.trim().slice(0, 60) || DEFAULT_BOOK_CATEGORIES[0];
  const slug = slugifyCategory(cleanName);

  const existing = await prisma.bookCategory.findFirst({
    where: { OR: [{ slug }, { name: cleanName }] },
  });
  if (existing) return existing;

  return prisma.bookCategory.create({
    data: { slug, name: cleanName },
  });
}

async function getCategoriesWithCounts() {
  for (const name of DEFAULT_BOOK_CATEGORIES) {
    await ensureBookCategory(name);
  }

  const books = await prisma.bookShare.findMany({
    where: { hidden: false },
    select: { category: true },
  });

  for (const b of books) {
    if (b.category?.trim()) {
      await ensureBookCategory(b.category);
    }
  }

  const allCategories = await prisma.bookCategory.findMany({
    orderBy: { createdAt: "asc" },
  });

  const countBySlug = new Map<string, number>();
  for (const b of books) {
    const s = slugifyCategory(b.category);
    countBySlug.set(s, (countBySlug.get(s) ?? 0) + 1);
  }

  return allCategories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    count: countBySlug.get(c.slug) ?? 0,
  }));
}

export async function GET() {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [categories, books] = await Promise.all([
    getCategoriesWithCounts(),
    prisma.bookShare.findMany({
      where: { hidden: false },
      include: { user: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    books,
    categories,
    viewer: { id: user.id, role: user.role },
  });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    title?: string;
    authorName?: string;
    category?: string;
    reflection?: string;
    rating?: number;
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
  };

  if (!body.title?.trim() || !body.authorName?.trim() || !body.reflection?.trim()) {
    return NextResponse.json(
      { error: "Book title, author, and your reflection are required." },
      { status: 400 }
    );
  }

  const resolved = resolveMediaAttachments(body);
  if (resolved.error) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  const savedCategory = await ensureBookCategory(body.category || DEFAULT_BOOK_CATEGORIES[0]);
  const rating = Math.min(5, Math.max(1, Number(body.rating ?? 5)));

  const book = await prisma.bookShare.create({
    data: {
      userId: user.id,
      title: body.title.trim(),
      authorName: body.authorName.trim(),
      category: savedCategory.name,
      reflection: body.reflection.trim(),
      rating,
      imageUrl: resolved.imageUrl,
      videoUrl: resolved.videoUrl,
      youtubeUrl: resolved.youtubeUrl,
    },
  });

  const categories = await getCategoriesWithCounts();
  return NextResponse.json({ book, categories }, { status: 201 });
}
