import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettingWithSource, maskApiKey, setSiteSetting } from "@/lib/settings";

const KEY = "GOOGLE_MAPS_API_KEY";

export async function GET() {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [{ value, source }, row] = await Promise.all([
    getSiteSettingWithSource(KEY),
    prisma.siteSetting.findUnique({ where: { key: KEY }, select: { updatedAt: true } }),
  ]);

  return NextResponse.json({
    configured: Boolean(value),
    maskedKey: maskApiKey(value),
    source,
    updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
  });
}

export async function PUT(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as { apiKey?: string };
  const apiKey = body.apiKey?.trim() ?? "";
  if (!apiKey || !apiKey.startsWith("AIza") || apiKey.length < 20) {
    return NextResponse.json(
      { error: "Please enter a valid Google Maps API key (starts with AIza and at least 20 characters)." },
      { status: 400 }
    );
  }

  await setSiteSetting(KEY, apiKey);
  const { logAdminAction } = await import("@/lib/admin-audit");
  await logAdminAction(user.id, user.displayName, `Updated API key: ${KEY}`);
  const { value, source } = await getSiteSettingWithSource(KEY);
  return NextResponse.json({
    ok: true,
    configured: Boolean(value),
    maskedKey: maskApiKey(value),
    source,
    updatedAt: new Date().toISOString(),
  });
}

export async function DELETE() {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await setSiteSetting(KEY, null);
  const { value, source } = await getSiteSettingWithSource(KEY);
  return NextResponse.json({
    ok: true,
    configured: Boolean(value),
    maskedKey: maskApiKey(value),
    source,
    updatedAt: null,
  });
}
