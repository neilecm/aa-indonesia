import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CommunityDetailClient } from "@/components/CommunityDetailClient";
import { DeleteCommunityButton } from "@/components/DeleteCommunityButton";
import { CommunityGlyph } from "@/components/Icons";
import { MediaRenderer } from "@/components/MediaRenderer";

export const dynamic = "force-dynamic";

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getApprovedUser();
  if (!user) redirect("/community/login");

  const { id } = await params;
  const community = await prisma.community.findUnique({
    where: { id },
    include: {
      members: { where: { userId: user.id }, select: { role: true } },
      topics: {
        where: { hidden: false },
        include: {
          author: { select: { id: true, displayName: true } },
          replies: {
            where: { hidden: false },
            include: { author: { select: { id: true, displayName: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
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

  if (!community) notFound();

  const isMod = community.members.some((m) => m.role === "MODERATOR");
  const canDelete = user.role === "ADMIN" || user.role === "SECRETARY" || community.createdById === user.id || isMod;

  const { canViewerSeeTaggedMedia } = await import("@/lib/tags");
  const topicTags = await prisma.mediaTag.findMany({
    where: { targetType: "TOPIC", targetId: { in: community.topics.map((t) => t.id) } },
  });
  const visibleTopics = community.topics.filter((t) =>
    canViewerSeeTaggedMedia(
      topicTags.filter((tag) => tag.targetId === t.id),
      user.id,
      t.authorId
    )
  );

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-blue-200/80 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/community/groups" className="text-xs font-medium text-[#3b6ea5]">
            ← All Communities
          </Link>
          {canDelete && (
            <DeleteCommunityButton communityId={community.id} communityName={community.name} />
          )}
        </div>
        <h1 className="mt-2 flex items-center gap-2.5 text-2xl font-semibold text-[#1f1f1f]">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f0fe]">
            <CommunityGlyph slug={community.slug} className="h-4 w-4 text-[#3b6ea5]" />
          </span>
          <span>{community.name}</span>
        </h1>
        <p className="mt-1 text-sm text-[#444746]">{community.description}</p>
        <MediaRenderer
          imageUrl={community.imageUrl}
          videoUrl={community.videoUrl}
          youtubeUrl={community.youtubeUrl}
          alt={`${community.name} cover`}
        />
      </div>

      <CommunityDetailClient
        communityId={community.id}
        currentUserId={user.id}
        isPrivileged={isPrivilegedRole(user.role)}
        topics={visibleTopics.map((t) => ({
          ...t,
          createdAt: t.createdAt.toISOString(),
          replies: t.replies.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
        }))}
        polls={community.polls.map((p) => ({
          id: p.id,
          question: p.question,
          creatorId: p.creatorId,
          canDelete: p.creatorId === user.id || isPrivilegedRole(user.role),
          userVoteOptionId: p.votes[0]?.optionId ?? null,
          options: p.options.map((o) => ({
            id: o.id,
            label: o.label,
            voteCount: o._count.votes,
          })),
        }))}
      />
    </div>
  );
}
