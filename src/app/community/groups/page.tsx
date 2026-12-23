import { redirect } from "next/navigation";
import { getApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getKademliaClusterStatus } from "@/lib/kademlia";
import { CommunitiesClient } from "@/components/CommunitiesClient";

export const dynamic = "force-dynamic";

export default async function CommunitiesPage() {
  const user = await getApprovedUser();
  if (!user) redirect("/community/login");

  const [communities, kademliaNodes] = await Promise.all([
    prisma.community.findMany({
      include: {
        _count: { select: { members: true, topics: true, polls: true } },
        members: { where: { userId: user.id }, select: { id: true, role: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    getKademliaClusterStatus(),
  ]);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-blue-200/80 bg-white p-6">
        <h1 className="text-xl font-semibold text-[#3b6ea5]">Fellowship Communities</h1>
        <p className="mt-1 text-xs text-[#444746]">
          Create or delete communities, share images and videos directly, discuss in forums, and vote in polls.
        </p>
      </div>
      <CommunitiesClient
        kademliaNodes={kademliaNodes}
        communities={communities.map((c) => {
          const isMod = c.members.some((m) => m.role === "MODERATOR");
          const canDelete = user.role === "ADMIN" || user.role === "SECRETARY" || c.createdById === user.id || isMod;
          return {
            id: c.id,
            slug: c.slug,
            name: c.name,
            description: c.description,
            category: c.category,
            imageUrl: c.imageUrl,
            videoUrl: c.videoUrl,
            youtubeUrl: c.youtubeUrl,
            joined: c.members.length > 0,
            canDelete,
            memberCount: c._count.members,
            topicCount: c._count.topics,
            pollCount: c._count.polls,
          };
        })}
      />
    </div>
  );
}
