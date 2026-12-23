import Link from "next/link";
import { redirect } from "next/navigation";
import { getApprovedUser } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { ScrapWallClient } from "@/components/ScrapWallClient";
import { GratitudeActionsClient } from "@/components/GratitudeActionsClient";
import { MediaRenderer } from "@/components/MediaRenderer";
import { MemberAvatar } from "@/components/MemberAvatar";
import { TagApprovalsClient } from "@/components/TagApprovalsClient";
import { canViewerSeeTaggedMedia } from "@/lib/tags";
import { JoinZoomButton } from "@/components/JoinZoomButton";
import { formatDay, formatTime12h, formatTimezoneLabel, minutesUntilMeeting } from "@/lib/i18n";
import { normalizeZoomJoinUrl } from "@/lib/zoom";
import { distanceKm } from "@/lib/listings";
import {
  BookOpen,
  Calendar,
  CommunityGlyph,
  EyeOff,
  ShieldCheck,
  WhatsAppLink,
} from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function CommunityHomePage() {
  const user = await getApprovedUser();
  if (!user) {
    redirect("/community/login");
  }

  const [rawScraps, approvedNotes, pendingNotes, memberships, books, pendingTags, activeMeetings] =
    await Promise.all([
      prisma.scrap.findMany({
        where: { recipientId: user.id, hidden: false },
        include: { author: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.gratitudeNote.findMany({
        where: { recipientId: user.id, approved: true, hidden: false },
        include: { author: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.gratitudeNote.findMany({
        where: { recipientId: user.id, approved: false, hidden: false },
        include: { author: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.communityMember.findMany({
        where: { userId: user.id },
        include: { community: true },
      }),
      prisma.bookShare.findMany({
        where: { userId: user.id, hidden: false },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.mediaTag.findMany({
        where: { taggedUserId: user.id, status: "PENDING" },
        include: {
          taggedBy: { select: { id: true, displayName: true } },
          albumPhoto: {
            select: {
              id: true,
              caption: true,
              imageUrl: true,
              videoUrl: true,
              youtubeUrl: true,
              album: { select: { id: true, title: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.meeting.findMany({
        where: { isActive: true, isPaused: false },
      }),
    ]);

  const nextZoomMeeting = [...activeMeetings]
    .filter((m) => normalizeZoomJoinUrl(m.zoomUrl, m.zoomMeetingId) !== null)
    .sort((a, b) => minutesUntilMeeting(a) - minutesUntilMeeting(b))[0];

  const closestMeetings =
    user.lat != null && user.lng != null
      ? activeMeetings
          .filter((m) => m.lat != null && m.lng != null)
          .map((m) => ({
            ...m,
            distanceKm: distanceKm(user.lat!, user.lng!, m.lat!, m.lng!),
          }))
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 5)
      : [];

  const scrapTags = await prisma.mediaTag.findMany({
    where: { targetType: "SCRAP", targetId: { in: rawScraps.map((s) => s.id) } },
  });
  const scraps = rawScraps.filter((s) =>
    canViewerSeeTaggedMedia(
      scrapTags.filter((t) => t.targetId === s.id),
      user.id,
      s.authorId
    )
  );

  const decryptedBio = decryptText(user.bio);
  const decryptedWhatsapp = decryptText(user.whatsapp);
  const decryptedHomeGroup = decryptText(user.homeGroup);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Left Orkut Profile Sidebar */}
      <aside className="space-y-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6">
          <div className="flex items-center gap-3">
            <MemberAvatar displayName={user.displayName} avatarUrl={user.avatarUrl} size="md" />
            <div>
              <h1 className="text-base font-semibold text-[#1f1f1f]">{user.displayName}</h1>
              <span
                className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  user.ghostMode
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                {user.ghostMode ? (
                  <>
                    <EyeOff strokeWidth={1.75} className="h-3 w-3" />
                    <span>Ghost Mode (Hidden)</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck strokeWidth={1.75} className="h-3 w-3" />
                    <span>Visible to Members</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {decryptedBio && <p className="mt-3 text-xs text-[#444746]">{decryptedBio}</p>}

          <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#444746]">WhatsApp:</dt>
              <dd className="font-medium text-[#1f1f1f]">
                {user.showWhatsapp && decryptedWhatsapp ? (
                  <WhatsAppLink phone={decryptedWhatsapp} />
                ) : (
                  "Hidden"
                )}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#444746]">Home Group:</dt>
              <dd className="font-medium text-[#1f1f1f]">
                {user.showHomeGroup && decryptedHomeGroup ? decryptedHomeGroup : "Hidden"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#444746]">12th-Step Calls:</dt>
              <dd className="font-medium text-[#1f1f1f]">
                {user.available12Step ? "Available" : "Off"}
              </dd>
            </div>
          </dl>

          <Link
            href="/community/settings"
            className="mt-4 block w-full rounded-full bg-[#0b57d0] py-2 text-center text-xs font-semibold text-white transition hover:bg-[#0842a0]"
          >
            Customize Profile & Anonymity
          </Link>
        </div>

        {/* My Communities */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1f1f1f]">My Communities</h2>
            <Link href="/community/groups" className="text-xs font-medium text-[#0b57d0]">
              Browse all
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {memberships.map((m) => (
              <Link
                key={m.id}
                href={`/community/groups/${m.community.id}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#f0f4f9] px-3 py-1.5 text-xs font-medium text-[#1f1f1f] transition hover:bg-[#e8f0fe] hover:text-[#0b57d0]"
              >
                <CommunityGlyph slug={m.community.slug} className="h-3.5 w-3.5 text-[#0b57d0]" />
                <span>{m.community.name}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* My Books */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1f1f1f]">My Bookshelf</h2>
            <Link href="/community/books" className="text-xs font-medium text-[#0b57d0]">
              Add book
            </Link>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#444746]">
            {books.length === 0 ? (
              <li className="text-slate-400">No books shared yet.</li>
            ) : (
              books.map((b) => (
                <li key={b.id}>
                  <Link
                    href="/community/books"
                    className="inline-flex items-center gap-1.5 font-medium text-[#1f1f1f] transition hover:text-[#0b57d0]"
                  >
                    <BookOpen strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0 text-[#0b57d0]" />
                    <span>{b.title}</span>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </div>
      </aside>

      {/* Main Wall, Tag Approvals & Gratitude Column */}
      <div className="min-w-0 space-y-6 lg:col-span-2">
        {(user.lat == null || user.lng == null) && (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-[#444746]">
            Add your area in{" "}
            <Link href="/community/settings" className="font-semibold text-[#0b57d0] hover:underline">
              Customize Profile &amp; Anonymity
            </Link>{" "}
            to see the closest in-person meetings to you.
          </div>
        )}
        {user.lat != null && user.lng != null && (
          <section
            data-testid="closest-meetings-card"
            className="rounded-3xl border border-slate-200/80 bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#1f1f1f]">
                  Closest Meetings to You
                </h2>
                <p className="text-xs text-[#444746]">
                  {user.locationName ? `Near ${user.locationName}` : "Based on your pinned location"}
                </p>
              </div>
              <Link href="/en/meetings" className="text-xs font-semibold text-[#0b57d0] hover:underline">
                Full Schedule →
              </Link>
            </div>
            {closestMeetings.length === 0 ? (
              <p className="mt-3 text-xs text-[#444746]">
                No in-person meetings with map pins yet. Check the full schedule for online Zoom meetings.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {closestMeetings.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <div className="font-semibold text-[#1f1f1f]">{m.title}</div>
                      <div className="text-[#444746]">
                        {formatDay(m.dayOfWeek, "en")} • {formatTime12h(m.time24)} ({formatTimezoneLabel(m.timezone)})
                        {m.venueName ? ` • ${m.venueName}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#e8f0fe] px-2.5 py-0.5 font-semibold text-[#0b57d0]">
                        {m.distanceKm < 1
                          ? `${Math.round(m.distanceKm * 1000)} m`
                          : `${m.distanceKm.toFixed(1)} km`}
                      </span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-[#f0f4f9] px-3 py-1 font-semibold text-[#1f1f1f] hover:bg-slate-200"
                      >
                        Open in Google Maps
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {nextZoomMeeting && (
          <section className="rounded-3xl border border-blue-200/80 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0b57d0]">
                  <Calendar strokeWidth={1.75} className="h-3.5 w-3.5" />
                  <span>Next Online Zoom Meeting</span>
                </span>
                <h2 className="mt-1 break-words text-sm font-semibold text-[#1f1f1f]">
                  {nextZoomMeeting.title}
                </h2>
                <p className="text-xs text-[#444746]">
                  {formatDay(nextZoomMeeting.dayOfWeek, "en")} • {nextZoomMeeting.time24} (
                  {formatTime12h(nextZoomMeeting.time24)}){" "}
                  {formatTimezoneLabel(nextZoomMeeting.timezone)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <JoinZoomButton
                  meetingTitle={nextZoomMeeting.title}
                  format={nextZoomMeeting.format}
                  zoomUrl={nextZoomMeeting.zoomUrl}
                  zoomMeetingId={nextZoomMeeting.zoomMeetingId}
                  zoomPasscode={nextZoomMeeting.zoomPasscode}
                  compact
                />
                <Link
                  href="/en/meetings"
                  className="inline-flex min-h-[34px] items-center rounded-full bg-[#f0f4f9] px-3.5 py-1.5 text-xs font-medium text-[#1f1f1f] hover:bg-slate-200"
                >
                  Full Schedule
                </Link>
              </div>
            </div>
          </section>
        )}

        <TagApprovalsClient pendingTags={pendingTags} />

        {pendingNotes.length > 0 && (
          <section className="rounded-3xl bg-[#f0f4f9] p-5">
            <h2 className="text-sm font-semibold text-[#0b57d0]">
              Pending Gratitude Notes (Require Your Approval)
            </h2>
            <div className="mt-3 space-y-3">
              {pendingNotes.map((n) => (
                <div key={n.id} className="rounded-2xl bg-white p-4 text-xs">
                  <strong className="text-[#0b57d0]">{n.author.displayName}</strong> wrote:
                  <p className="mt-1 text-[#444746]">{n.body}</p>
                  <MediaRenderer
                    imageUrl={n.imageUrl}
                    videoUrl={n.videoUrl}
                    youtubeUrl={n.youtubeUrl}
                    alt="Pending gratitude attachment"
                    compact
                  />
                  <GratitudeActionsClient noteId={n.id} />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6">
          <h2 className="text-base font-semibold text-[#1f1f1f]">My Scrapbook Wall</h2>
          <p className="mb-4 text-xs text-[#444746]">
            Visible only to approved members (never indexed by search engines).
          </p>
          <ScrapWallClient
            recipientId={user.id}
            isOwnProfile
            scraps={scraps.map((s) => ({
              ...s,
              createdAt: s.createdAt.toISOString(),
            }))}
          />
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6">
          <h2 className="text-base font-semibold text-[#1f1f1f]">Gratitude Notes</h2>
          {approvedNotes.length === 0 ? (
            <p className="mt-2 text-xs text-[#444746]">
              No approved gratitude notes yet.{" "}
              <Link href="/community/members" className="font-semibold text-[#0b57d0] hover:underline">
                Browse members
              </Link>{" "}
              or share a note in{" "}
              <Link href="/community/groups" className="font-semibold text-[#0b57d0] hover:underline">
                Communities
              </Link>
              .
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {approvedNotes.map((n) => (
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
