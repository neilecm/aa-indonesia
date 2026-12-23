import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { sanitizeMemberProfile } from "@/lib/privacy";

export async function GET() {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  const users = await prisma.user.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
  });

  const members = users
    .map((u) => sanitizeMemberProfile(u, viewer, { forDirectory: true }))
    .filter((m): m is NonNullable<typeof m> => m !== null);

  return NextResponse.json({ members });
}
