import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const scrap = await prisma.scrap.findUnique({ where: { id } });
  if (!scrap) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (scrap.authorId !== user.id && scrap.recipientId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.scrap.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
