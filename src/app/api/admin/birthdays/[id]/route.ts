import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { logAdminAction } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await ctx.params;
  const existing = await prisma.sobrietyRecord.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  const body = (await req.json()) as {
    displayName?: string;
    sobrietyStartDate?: string;
    availableToSponsor?: boolean;
    homeGroup?: string | null;
    notes?: string | null;
  };

  let nextDate: Date | undefined;
  if (body.sobrietyStartDate !== undefined) {
    const dateStr = body.sobrietyStartDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json({ error: "Valid sobriety date (YYYY-MM-DD) is required." }, { status: 400 });
    }
    nextDate = new Date(`${dateStr}T00:00:00.000Z`);
    if (Number.isNaN(nextDate.getTime())) {
      return NextResponse.json({ error: "Invalid sobriety date." }, { status: 400 });
    }
  }

  const updated = await prisma.sobrietyRecord.update({
    where: { id },
    data: {
      ...(body.displayName !== undefined ? { displayName: body.displayName.trim() } : {}),
      ...(nextDate ? { sobrietyStartDate: nextDate } : {}),
      ...(body.availableToSponsor !== undefined ? { availableToSponsor: Boolean(body.availableToSponsor) } : {}),
      ...(body.homeGroup !== undefined ? { homeGroup: body.homeGroup?.trim() || null } : {}),
      ...(body.notes !== undefined ? { notes: body.notes?.trim() || null } : {}),
    },
  });

  await logAdminAction(admin.id, admin.displayName, `Updated sobriety record: ${updated.displayName}`);
  return NextResponse.json({ record: updated });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await ctx.params;
  const existing = await prisma.sobrietyRecord.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  await prisma.sobrietyRecord.delete({ where: { id } });
  await logAdminAction(admin.id, admin.displayName, `Deleted sobriety record: ${existing.displayName}`);
  return NextResponse.json({ ok: true });
}
