import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { logAdminAction } from "@/lib/admin-audit";

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const actor = await getApprovedUser();
  if (!actor || actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await ctx.params;
  const lang = await prisma.spokenLanguage.findUnique({ where: { id } });
  if (!lang) return NextResponse.json({ error: "Language not found." }, { status: 404 });

  await prisma.spokenLanguage.delete({ where: { id } });
  await logAdminAction(actor.id, actor.displayName, `Language removed: ${lang.name}`);
  return NextResponse.json({ ok: true });
}
