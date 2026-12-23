import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: bookId } = await ctx.params;
  const book = await prisma.bookShare.findUnique({ where: { id: bookId } });
  if (!book || book.hidden) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const body = (await req.json()) as {
    question?: string;
    options?: string[];
  };

  const question = body.question?.trim() ?? "";
  const options = (body.options ?? [])
    .map((o) => o.trim().slice(0, 120))
    .filter(Boolean);

  if (!question) {
    return NextResponse.json(
      { error: "Poll question is required." },
      { status: 400 }
    );
  }
  if (options.length < 2 || options.length > 4) {
    return NextResponse.json(
      { error: "Please provide between 2 and 4 poll options." },
      { status: 400 }
    );
  }

  const poll = await prisma.bookPoll.create({
    data: {
      bookId,
      creatorId: user.id,
      question: question.slice(0, 240),
      options: {
        create: options.map((label) => ({ label })),
      },
    },
    include: {
      options: { include: { _count: { select: { votes: true } } } },
    },
  });

  return NextResponse.json({ poll }, { status: 201 });
}
