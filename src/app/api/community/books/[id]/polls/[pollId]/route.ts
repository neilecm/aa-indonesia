import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string; pollId: string }> }
) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: bookId, pollId } = await ctx.params;
  const poll = await prisma.bookPoll.findUnique({ where: { id: pollId } });
  if (!poll || poll.bookId !== bookId) {
    return NextResponse.json({ error: "Poll not found" }, { status: 404 });
  }

  if (poll.creatorId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.bookPoll.delete({ where: { id: pollId } });
  return NextResponse.json({ ok: true });
}
