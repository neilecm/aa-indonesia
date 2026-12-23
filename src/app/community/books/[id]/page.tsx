import { notFound, redirect } from "next/navigation";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BookDetailClient } from "@/components/BookDetailClient";

export const dynamic = "force-dynamic";

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getApprovedUser();
  if (!user) redirect("/community/login");

  const { id } = await params;
  const book = await prisma.bookShare.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, displayName: true } },
      posts: {
        include: { author: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: "desc" },
      },
      polls: {
        include: {
          options: { include: { _count: { select: { votes: true } } } },
          votes: { where: { userId: user.id }, select: { optionId: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!book || book.hidden) notFound();

  return (
    <BookDetailClient
      book={{
        id: book.id,
        title: book.title,
        authorName: book.authorName,
        category: book.category,
        reflection: book.reflection,
        rating: book.rating,
        imageUrl: book.imageUrl,
        videoUrl: book.videoUrl,
        youtubeUrl: book.youtubeUrl,
        user: book.user,
      }}
      posts={book.posts.map((p) => ({
        id: p.id,
        content: p.content,
        imageUrl: p.imageUrl,
        videoUrl: p.videoUrl,
        youtubeUrl: p.youtubeUrl,
        createdAt: p.createdAt.toISOString(),
        author: p.author,
      }))}
      polls={book.polls.map((poll) => ({
        id: poll.id,
        question: poll.question,
        creatorId: poll.creatorId,
        canDelete: poll.creatorId === user.id || isPrivilegedRole(user.role),
        userVoteOptionId: poll.votes[0]?.optionId ?? null,
        options: poll.options.map((opt) => ({
          id: opt.id,
          label: opt.label,
          voteCount: opt._count.votes,
        })),
      }))}
      currentUserId={user.id}
      isPrivileged={isPrivilegedRole(user.role)}
    />
  );
}
