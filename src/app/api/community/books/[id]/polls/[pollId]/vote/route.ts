import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string; pollId: string }> }
) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: bookId, pollId } = await ctx.params;
  const body = (await req.json()) as { optionId?: string };
  const optionId = body.optionId?.trim();
  if (!optionId) {
    return NextResponse.json({ error: "optionId is required." }, { status: 400 });
  }

  const option = await prisma.bookPollOption.findUnique({
    where: { id: optionId },
    include: { poll: { select: { id: true, bookId: true } } },
  });
  if (!option || option.poll.id !== pollId || option.poll.bookId !== bookId) {
    return NextResponse.json({ error: "Invalid poll option." }, { status: 404 });
  }

  const vote = await prisma.bookPollVote.upsert({
    where: { pollId_userId: { pollId, userId: user.id } },
    update: { optionId },
    create: { pollId, optionId, userId: user.id },
  });

  return NextResponse.json({ vote });
}
