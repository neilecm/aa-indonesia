import Link from "next/link";
import { redirect } from "next/navigation";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { ScrapWallClient } from "@/components/ScrapWallClient";
import { DailyGratitudeCard } from "@/components/DailyGratitudeCard";
import { GratitudeActionsClient } from "@/components/GratitudeActionsClient";
import { MediaRenderer } from "@/components/MediaRenderer";
import { MemberAvatar } from "@/components/MemberAvatar";
import { TagApprovalsClient } from "@/components/TagApprovalsClient";
import { canViewerSeeScrap } from "@/lib/tags";
import { JoinZoomButton } from "@/components/JoinZoomButton";
import { formatDay, formatTime12h, formatTimezoneLabel, minutesUntilMeeting } from "@/lib/i18n";
import { getCommunityDict } from "@/lib/community-i18n";
import { getServerLocale } from "@/lib/server-locale";
import { normalizeZoomJoinUrl } from "@/lib/zoom";
import { distanceKm } from "@/lib/listings";
import { MapPin } from "lucide-react";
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
  const locale = await getServerLocale();
  const dict = getCommunityDict(locale);

  const [rawScraps, pendingNotes, memberships, books, pendingTags, activeMeetings] =
    await Promise.all([
      prisma.scrap.findMany({
        where: { recipientId: user.id, hidden: false },
        include: { author: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: "desc" },
        take: 25,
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

  const memberLat = user.locationLat ?? user.lat;
  const memberLng = user.locationLng ?? user.lng;
  const memberArea = user.locationArea ?? user.locationName;

  const closestMeetings =
    memberLat != null && memberLng != null
      ? activeMeetings
          .filter((m) => m.lat != null && m.lng != null)
          .map((m) => ({
            ...m,
            distanceKm: distanceKm(memberLat, memberLng, m.lat!, m.lng!),
          }))
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 5)
      : [];

  const scrapIdsForTags = pendingTags
    .filter((t) => t.targetType === "SCRAP")
    .map((t) => t.targetId);
  const [scrapTags, taggedScraps] = await Promise.all([
    prisma.mediaTag.findMany({
      where: { targetType: "SCRAP", targetId: { in: rawScraps.map((s) => s.id) } },
    }),
    scrapIdsForTags.length > 0
      ? prisma.scrap.findMany({
          where: { id: { in: scrapIdsForTags } },
          select: { id: true, body: true, imageUrl: true, videoUrl: true, youtubeUrl: true },
        })
      : Promise.resolve([]),
  ]);
  const taggedScrapMap = new Map(taggedScraps.map((s) => [s.id, s]));
  const enrichedPendingTags = pendingTags.map((t) => ({
    ...t,
    scrap: t.targetType === "SCRAP" ? taggedScrapMap.get(t.targetId) ?? null : null,
  }));

  const scraps = rawScraps.filter((s) =>
    canViewerSeeScrap(
      s,
      scrapTags.filter((t) => t.targetId === s.id),
      user.id,
      isPrivilegedRole(user.role)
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
                    <span>{dict.home.ghostMode}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck strokeWidth={1.75} className="h-3 w-3" />
                    <span>{dict.home.visibleToMembers}</span>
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
                  locale === "id" ? "Tersembunyi" : "Hidden"
                )}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#444746]">{dict.home.homeGroup}</dt>
              <dd className="font-medium text-[#1f1f1f]">
                {user.showHomeGroup && decryptedHomeGroup ? decryptedHomeGroup : locale === "id" ? "Tersembunyi" : "Hidden"}
              </dd>
            </div>
            {user.showLocationArea && memberArea && (
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1 text-[#444746]">
                  <MapPin className="h-3.5 w-3.5 text-[#0b57d0]" strokeWidth={1.75} />
                  <span>{dict.home.areaLabel}</span>
                </dt>
                <dd className="font-medium text-[#1f1f1f]">{memberArea}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#444746]">{dict.home.stepCalls}</dt>
              <dd className="font-medium text-[#1f1f1f]">
                {user.available12Step ? dict.home.available : dict.home.off}
              </dd>
            </div>
          </dl>

          <Link
            href="/community/settings"
            className="mt-4 block w-full rounded-full bg-[#0b57d0] py-2 text-center text-xs font-semibold text-white transition hover:bg-[#0842a0]"
          >
            {dict.home.customizeProfile}
          </Link>
        </div>

        {/* My Communities */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1f1f1f]">{dict.home.myCommunities}</h2>
            <Link href="/community/groups" className="text-xs font-medium text-[#0b57d0]">
              {dict.home.browseAll}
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
            <h2 className="text-sm font-semibold text-[#1f1f1f]">{dict.home.myBookshelf}</h2>
            <Link href="/community/books" className="text-xs font-medium text-[#0b57d0]">
              {dict.home.addBook}
            </Link>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#444746]">
            {books.length === 0 ? (
              <li className="text-slate-400">{dict.home.noBooks}</li>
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
        {(memberLat == null || memberLng == null) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-[#444746]">
            <span>
              {dict.home.areaPromptPrefix} {dict.home.areaPromptSuffix}
            </span>
            <Link href="/community/settings" className="font-semibold text-[#0b57d0] hover:underline">
              {dict.home.setLocationLink}
            </Link>
          </div>
        )}
        {memberLat != null && memberLng != null && (
          <section
            data-testid="closest-meetings-card"
            className="rounded-3xl border border-slate-200/80 bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#1f1f1f]">
                  {dict.home.closestMeetingsTitle}
                </h2>
                <p className="text-xs text-[#444746]">
                  {memberArea
                    ? `${dict.home.nearAreaPrefix}${memberArea}`
                    : dict.home.basedOnPinnedLocation}
                </p>
              </div>
              <Link href="/en/meetings" className="text-xs font-semibold text-[#0b57d0] hover:underline">
                {dict.home.fullSchedule} →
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
                  <span>{dict.home.nextZoomMeeting}</span>
                </span>
                <h2 className="mt-1 break-words text-sm font-semibold text-[#1f1f1f]">
                  {nextZoomMeeting.title}
                </h2>
                <p className="text-xs text-[#444746]">
                  {formatDay(nextZoomMeeting.dayOfWeek, locale)} • {nextZoomMeeting.time24} (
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
                  href={`/${locale}/meetings`}
                  className="inline-flex min-h-[34px] items-center rounded-full bg-[#f0f4f9] px-3.5 py-1.5 text-xs font-medium text-[#1f1f1f] hover:bg-slate-200"
                >
                  {dict.home.fullSchedule}
                </Link>
              </div>
            </div>
          </section>
        )}

        <TagApprovalsClient pendingTags={enrichedPendingTags} />

        {pendingNotes.length > 0 && (
          <section className="rounded-3xl bg-[#f0f4f9] p-5">
            <h2 className="text-sm font-semibold text-[#0b57d0]">
              {dict.home.pendingGratitude}
            </h2>
            <div className="mt-3 space-y-3">
              {pendingNotes.map((n) => (
                <div key={n.id} className="rounded-2xl bg-white p-4 text-xs">
                  <strong className="text-[#0b57d0]">{n.author.displayName}</strong>:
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
          <h2 className="text-base font-semibold text-[#1f1f1f]">{dict.home.myScrapbookWall}</h2>
          <p className="mb-4 text-xs text-[#444746]">
            {dict.home.scrapbookSubtitle}
          </p>
          <ScrapWallClient
            recipientId={user.id}
            currentUserId={user.id}
            isPrivileged={isPrivilegedRole(user.role)}
            isOwnProfile
            scraps={scraps.map((s) => ({
              ...s,
              createdAt: s.createdAt.toISOString(),
            }))}
          />
        </section>

        <DailyGratitudeCard />
      </div>
    </div>
  );
}
