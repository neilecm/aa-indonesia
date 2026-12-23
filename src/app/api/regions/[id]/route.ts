import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { slugifyRegion } from "@/lib/regions";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await ctx.params;
  const body = (await req.json()) as { name?: string };
  const name = (body.name ?? "").trim().slice(0, 60);
  const slug = slugifyRegion(name);
  if (name.length < 2 || !slug) {
    return NextResponse.json({ error: "Valid hometown name required." }, { status: 400 });
  }

  const region = await prisma.region.update({
    where: { id },
    data: { name, slug },
  });
  return NextResponse.json({ region });
}

const PROTECTED_SLUGS = new Set(["jakarta", "tangerang", "surabaya", "jakarta-alanon", "bali-alanon", "bali", "online"]);

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { getApprovedUser } = await import("@/lib/auth");
  const actor = await getApprovedUser();
  if (!actor || actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await ctx.params;
  const region = await prisma.region.findUnique({ where: { id } });
  if (!region) return NextResponse.json({ error: "Hometown not found." }, { status: 404 });
  if (PROTECTED_SLUGS.has(region.slug)) {
    return NextResponse.json({ error: `Cannot delete built-in region "${region.name}".` }, { status: 400 });
  }

  await prisma.region.delete({ where: { id } });
  const { logAdminAction } = await import("@/lib/admin-audit");
  await logAdminAction(actor.id, actor.displayName, `Hometown removed: ${region.name}`);
  return NextResponse.json({ ok: true });
}
