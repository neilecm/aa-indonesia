import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { decryptText, encryptText } from "@/lib/crypto";
import { resolveMediaAttachments } from "@/lib/media";

export const dynamic = "force-dynamic";

function getWibDateKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function prevDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}

function parseItems(raw: string): string[] {
  const plain = raw.startsWith("enc:v1:") ? decryptText(raw) ?? "[]" : raw;
  try {
    const parsed = JSON.parse(plain);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
    }
  } catch {
    // fallback newline split
  }
  return plain
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
}

function computeStreak(dateKeys: string[], todayKey: string): number {
  const set = new Set(dateKeys);
  let cursor = set.has(todayKey) ? todayKey : prevDateKey(todayKey);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = prevDateKey(cursor);
  }
  return streak;
}

export async function GET() {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  const todayKey = getWibDateKey();
  const [myRows, publicRows] = await Promise.all([
    prisma.gratitudeEntry.findMany({
      where: { userId: user.id },
      orderBy: [{ dateKey: "desc" }, { createdAt: "desc" }],
      take: 100,
    }),
    prisma.gratitudeEntry.findMany({
      where: { isPublic: true },
      include: { user: { select: { displayName: true } } },
      orderBy: [{ dateKey: "desc" }, { createdAt: "desc" }],
      take: 30,
    }),
  ]);

  const history = myRows.map((r) => ({
    id: r.id,
    dateKey: r.dateKey,
    items: parseItems(r.items),
    isPublic: r.isPublic,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  const todayEntries = history.filter((r) => r.dateKey === todayKey);
  const streak = computeStreak(
    myRows.map((r) => r.dateKey),
    todayKey
  );

  const fellowship = publicRows.map((r) => ({
    id: r.id,
    displayName: r.user.displayName,
    dateKey: r.dateKey,
    items: parseItems(r.items),
  }));

  return NextResponse.json({
    todayKey,
    todayEntries,
    todayEntry: todayEntries[0] ?? null,
    streak,
    history: history.filter((r) => r.dateKey !== todayKey),
    fellowship,
  });
}

async function createDailyGratitude(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  const body = (await req.json()) as {
    id?: string;
    items?: unknown[];
    isPublic?: boolean;
  };

  const items = Array.isArray(body.items)
    ? body.items
        .map((x) => (typeof x === "string" ? x.trim().slice(0, 240) : ""))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  if (items.length === 0) {
    return NextResponse.json({ error: "Please enter at least 1 gratitude item." }, { status: 400 });
  }

  const todayKey = getWibDateKey();
  const isPublic = Boolean(body.isPublic);
  const serialized = JSON.stringify(items);
  const storedItems = isPublic ? serialized : (encryptText(serialized) ?? serialized);

  if (typeof body.id === "string" && body.id.trim()) {
    const existing = await prisma.gratitudeEntry.findUnique({ where: { id: body.id.trim() } });
    if (!existing) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }
    if (existing.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const updated = await prisma.gratitudeEntry.update({
      where: { id: existing.id },
      data: { items: storedItems, isPublic },
    });
    return NextResponse.json({
      entry: {
        id: updated.id,
        dateKey: updated.dateKey,
        items,
        isPublic: updated.isPublic,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  }

  const entry = await prisma.gratitudeEntry.create({
    data: { userId: user.id, dateKey: todayKey, items: storedItems, isPublic },
  });

  return NextResponse.json(
    {
      entry: {
        id: entry.id,
        dateKey: entry.dateKey,
        items,
        isPublic: entry.isPublic,
        createdAt: entry.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}

export async function PUT(req: NextRequest) {
  return createDailyGratitude(req);
}

export async function POST(req: NextRequest) {
  const clone = req.clone();
  const body = (await clone.json().catch(() => ({}))) as {
    recipientId?: string;
    items?: unknown[];
    body?: string;
    imageUrl?: string;
    videoUrl?: string;
    youtubeUrl?: string;
  };

  // Daily Gratitude List create when `items` is provided (or no `recipientId`)
  if (Array.isArray(body.items) || !body.recipientId) {
    return createDailyGratitude(req);
  }

  const author = await getApprovedUser();
  if (!author) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  if (!body.recipientId || !body.body?.trim()) {
    return NextResponse.json({ error: "Recipient and note text are required." }, { status: 400 });
  }

  if (body.recipientId === author.id) {
    return NextResponse.json(
      { error: "Gratitude notes are written for other members." },
      { status: 400 }
    );
  }

  const resolved = resolveMediaAttachments(body);
  if (resolved.error) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  const note = await prisma.gratitudeNote.create({
    data: {
      recipientId: body.recipientId,
      authorId: author.id,
      body: body.body.trim(),
      imageUrl: resolved.imageUrl,
      videoUrl: resolved.videoUrl,
      youtubeUrl: resolved.youtubeUrl,
      approved: false,
    },
  });

  return NextResponse.json({ note }, { status: 201 });
}
