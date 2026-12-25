import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeMemberProfile } from "@/lib/privacy";
import { ScrapWallClient } from "@/components/ScrapWallClient";
import { SendGratitudeForm } from "@/components/SendGratitudeForm";
import { WhatsAppLink } from "@/components/Icons";
import { MediaRenderer } from "@/components/MediaRenderer";
import { MapPin } from "lucide-react";
import { MemberAvatar } from "@/components/MemberAvatar";
import { CountryFlag } from "@/components/CountryFlag";

export const dynamic = "force-dynamic";

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await getApprovedUser();
  if (!viewer) redirect("/community/login");

  const { id } = await params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.status !== "APPROVED") notFound();

  const profile = sanitizeMemberProfile(target, viewer, { forDirectory: true });
  if (!profile) {
    return (
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center text-sm text-[#444746]">
        This member currently has Ghost Mode enabled to protect their anonymity.
      </div>
    );
  }

  const [rawScraps, notes] = await Promise.all([
    prisma.scrap.findMany({
      where: { recipientId: target.id, hidden: false },
      include: { author: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.gratitudeNote.findMany({
      where: { recipientId: target.id, approved: true, hidden: false },
      include: { author: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const { canViewerSeeScrap } = await import("@/lib/tags");
  const scrapTags = await prisma.mediaTag.findMany({
    where: { targetType: "SCRAP", targetId: { in: rawScraps.map((s) => s.id) } },
  });
  const scraps = rawScraps.filter((s) =>
    canViewerSeeScrap(
      s,
      scrapTags.filter((t) => t.targetId === s.id),
      viewer.id,
      isPrivilegedRole(viewer.role)
    )
  );

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <aside className="space-y-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6">
          <div className="flex items-center gap-3">
            <MemberAvatar
              displayName={profile.displayName}
              avatarUrl={profile.avatarUrl}
              size="md"
            />
            <div>
              <h1 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-[#1f1f1f]">
                <CountryFlag code={profile.countryCode} className="h-4 w-6" />
                <span>{profile.displayName}</span>
              </h1>
              {profile.available12Step && (
                <span className="mt-1 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                  12th-Step Available
                </span>
              )}
            </div>
          </div>

          {profile.bio && <p className="mt-3 text-xs text-[#444746]">{profile.bio}</p>}

          <dl className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 text-xs">
            {profile.whatsapp && (
              <div className="flex items-center justify-between gap-4">
                <dt className="shrink-0 text-[#444746]">WhatsApp:</dt>
                <dd className="text-right">
                  <WhatsAppLink phone={profile.whatsapp} />
                </dd>
              </div>
            )}
            {profile.contactEmail && (
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-[#444746]">Email:</dt>
                <dd className="text-right font-medium text-[#0b57d0]">
                  <a href={`mailto:${profile.contactEmail}`} className="hover:underline">
                    {profile.contactEmail}
                  </a>
                </dd>
              </div>
            )}
            {profile.homeGroup && (
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-[#444746]">Home Group:</dt>
                <dd className="text-right font-medium text-[#1f1f1f]">{profile.homeGroup}</dd>
              </div>
            )}
            {profile.locationArea && (
              <div className="flex items-center justify-between gap-4">
                <dt className="flex shrink-0 items-center gap-1 text-[#444746]">
                  <MapPin className="h-3.5 w-3.5 text-[#0b57d0]" strokeWidth={1.75} />
                  <span>Area:</span>
                </dt>
                <dd className="text-right font-medium text-[#1f1f1f]">{profile.locationArea}</dd>
              </div>
            )}
            {profile.sobrietyDate && (
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-[#444746]">Sobriety Date:</dt>
                <dd className="text-right font-medium text-[#1f1f1f]">{profile.sobrietyDate}</dd>
              </div>
            )}
            {profile.languages && (
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-[#444746]">Languages:</dt>
                <dd className="text-right font-medium text-[#1f1f1f]">{profile.languages}</dd>
              </div>
            )}
          </dl>

          {profile.isOwnProfile && (
            <Link
              href="/community/settings"
              className="mt-4 block w-full rounded-full bg-[#3b6ea5] py-2 text-center text-xs font-semibold text-white transition hover:bg-blue-900"
            >
              Edit My Profile & Picture
            </Link>
          )}
        </div>

        {!profile.isOwnProfile && (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5">
            <h2 className="mb-2 text-sm font-semibold text-[#1f1f1f]">Send a Gratitude Note</h2>
            <SendGratitudeForm recipientId={profile.id} />
          </div>
        )}
      </aside>

      <div className="space-y-6 lg:col-span-2">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6">
          <h2 className="mb-3 text-base font-semibold text-[#1f1f1f]">
            {profile.displayName}&apos;s Scrapbook Wall
          </h2>
          <ScrapWallClient
            recipientId={profile.id}
            currentUserId={viewer.id}
            isPrivileged={isPrivilegedRole(viewer.role)}
            isOwnProfile={profile.isOwnProfile}
            scraps={scraps.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() }))}
          />
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6">
          <h2 className="text-base font-semibold text-[#1f1f1f]">Gratitude Notes</h2>
          {notes.length === 0 ? (
            <p className="mt-2 text-xs text-[#444746]">No approved gratitude notes yet.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {notes.map((n) => (
                <div key={n.id} className="rounded-2xl bg-[#f0f4f9] p-4 text-sm">
                  <div className="text-xs font-semibold text-[#0b57d0]">{n.author.displayName}</div>
                  <p className="mt-1 text-[#444746]">{n.body}</p>
                  <MediaRenderer
                    imageUrl={n.imageUrl}
                    videoUrl={n.videoUrl}
                    youtubeUrl={n.youtubeUrl}
                    alt="Gratitude attachment"
                    compact
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
