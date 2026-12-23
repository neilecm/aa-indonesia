import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: id, userId: user.id } },
  });

  if (existing) {
    await prisma.communityMember.delete({ where: { id: existing.id } });
    return NextResponse.json({ joined: false });
  }

  await prisma.communityMember.create({
    data: { communityId: id, userId: user.id, role: "MEMBER" },
  });
  return NextResponse.json({ joined: true });
}
