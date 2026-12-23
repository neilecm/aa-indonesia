import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { kademliaDeleteRecord } from "@/lib/kademlia";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const community = await prisma.community.findUnique({
    where: { id },
    include: {
      members: { where: { userId: user.id }, select: { role: true } },
    },
  });

  if (!community) {
    return NextResponse.json({ error: "Community not found." }, { status: 404 });
  }

  const isMod = community.members.some((m) => m.role === "MODERATOR");
  const canDelete =
    user.role === "ADMIN" || user.role === "SECRETARY" || community.createdById === user.id || isMod;

  if (!canDelete) {
    return NextResponse.json(
      { error: "Only Admins or the Community Creator/Moderator can delete this community." },
      { status: 403 }
    );
  }

  await prisma.community.delete({ where: { id } });
  await kademliaDeleteRecord(`community:${id}`);

  return NextResponse.json({ ok: true, deletedId: id });
}
