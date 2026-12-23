import { redirect } from "next/navigation";
import { getApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeMemberProfile } from "@/lib/privacy";
import { MembersDirectoryClient } from "@/components/MembersDirectoryClient";

export const dynamic = "force-dynamic";

export default async function MembersDirectoryPage() {
  const viewer = await getApprovedUser();
  if (!viewer) redirect("/community/login");

  const users = await prisma.user.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
  });

  const visible = users
    .map((u) => sanitizeMemberProfile(u, viewer, { forDirectory: true }))
    .filter((m): m is NonNullable<typeof m> => m !== null);

  return <MembersDirectoryClient members={visible} />;
}
