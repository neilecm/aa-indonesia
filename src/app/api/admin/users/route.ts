import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";
import { logAdminAction } from "@/lib/admin-audit";
import type { AccountStatus, UserRole } from "@prisma/client";

export const dynamic = "force-dynamic";

function safeDecrypt(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("enc:v1:")) return trimmed;
  const plain = decryptText(trimmed);
  if (!plain || plain.startsWith("enc:v1:")) return "(unavailable)";
  return plain;
}

export async function GET() {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const rawUsers = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
      status: true,
      assignedCity: true,
      homeGroup: true,
      inviteCodeUsed: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const users = rawUsers.map((u) => ({
    ...u,
    homeGroup: safeDecrypt(u.homeGroup),
  }));

  const inviteCodes = await prisma.inviteCode.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    currentUserId: admin.id,
    currentUserRole: admin.role,
    currentUserName: admin.displayName,
    users,
    inviteCodes,
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await req.json()) as {
    userId?: string;
    status?: AccountStatus;
    role?: UserRole;
    assignedCity?: string | null;
    reason?: string;
  };

  if (!body.userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id: body.userId },
    select: { id: true, displayName: true, role: true, status: true },
  });
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  // Self-lockout protection
  if (target.id === admin.id) {
    if (body.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Cannot suspend your own account." },
        { status: 400 }
      );
    }
    if (body.role && body.role !== target.role) {
      return NextResponse.json(
        { error: "Cannot change or demote your own role." },
        { status: 400 }
      );
    }
  }

  // Last-admin protection
  const wouldRemoveAdmin =
    target.role === "ADMIN" &&
    target.status === "APPROVED" &&
    (body.status === "SUSPENDED" || (body.role && body.role !== "ADMIN"));

  if (wouldRemoveAdmin) {
    const activeAdminCount = await prisma.user.count({
      where: { role: "ADMIN", status: "APPROVED" },
    });
    if (activeAdminCount <= 1) {
      return NextResponse.json(
        { error: "Cannot suspend or demote the last remaining active ADMIN." },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id: body.userId },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.role ? { role: body.role } : {}),
      ...(body.assignedCity !== undefined ? { assignedCity: body.assignedCity || null } : {}),
    },
    select: {
      id: true,
      displayName: true,
      role: true,
      status: true,
      assignedCity: true,
    },
  });

  if (body.role && body.role !== target.role) {
    await logAdminAction(admin.id, admin.displayName, `Role updated: ${target.displayName} → ${body.role}`);
  }
  if (body.status && body.status !== target.status) {
    const note = body.reason?.trim() ? ` (${body.reason.trim()})` : "";
    await logAdminAction(admin.id, admin.displayName, `Status updated: ${target.displayName} → ${body.status}${note}`);
  }

  return NextResponse.json({ user: updated });
}

export async function DELETE(req: NextRequest) {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { userId } = (await req.json().catch(() => ({}))) as { userId?: string };
  if (!userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }
  if (userId === admin.id) {
    return NextResponse.json({ error: "Cannot reject or delete your own account." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, displayName: true, status: true, role: true },
  });
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  if (target.role === "ADMIN") {
    return NextResponse.json({ error: "Cannot delete an ADMIN account." }, { status: 409 });
  }

  await prisma.user.delete({ where: { id: userId } });
  await logAdminAction(admin.id, admin.displayName, `Rejected/removed account: ${target.displayName}`);

  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const admin = await getApprovedUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await req.json()) as { label?: string; maxUses?: number; customCode?: string };
  const code = (
    body.customCode?.trim().toUpperCase() ||
    `AA-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  ).replace(/[^A-Z0-9-]/g, "");

  const invite = await prisma.inviteCode.create({
    data: {
      code,
      label: body.label?.trim() || "Fellowship Invite",
      maxUses: Number(body.maxUses ?? 50),
      createdById: admin.id,
    },
  });

  await logAdminAction(admin.id, admin.displayName, `Created invite code: ${code}`);
  return NextResponse.json({ invite }, { status: 201 });
}
