import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: pollId } = await context.params;
  const body = (await req.json()) as { optionId?: string };
  if (!body.optionId) {
    return NextResponse.json({ error: "optionId is required." }, { status: 400 });
  }

  await prisma.pollVote.upsert({
    where: { pollId_userId: { pollId, userId: user.id } },
    update: { optionId: body.optionId },
    create: { pollId, optionId: body.optionId, userId: user.id },
  });

  const poll = await prisma.communityPoll.findUnique({
    where: { id: pollId },
    include: { options: { include: { _count: { select: { votes: true } } } } },
  });

  return NextResponse.json({ poll });
}
