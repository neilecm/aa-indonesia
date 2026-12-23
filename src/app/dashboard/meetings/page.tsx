import { redirect } from "next/navigation";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isTeamsApiConfigured } from "@/lib/teams";
import { isZoomApiConfigured } from "@/lib/zoom-server";
import { AdminHeader } from "@/components/AdminHeader";
import { MeetingManagerClient } from "@/components/MeetingManagerClient";

export const dynamic = "force-dynamic";

export default async function DashboardMeetingsPage() {
  const actor = await getSecretaryOrAdmin();
  if (!actor) redirect("/community/login");

  const [meetings, contacts, regions, logs, suggestions] = await Promise.all([
    prisma.meeting.findMany({
      where: { isActive: true },
      orderBy: [{ dayOfWeek: "asc" }, { time24: "asc" }],
    }),
    prisma.helplineContact.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.region.findMany({ orderBy: { name: "asc" } }),
    prisma.meetingAuditLog.findMany({
      include: {
        meeting: { select: { title: true } },
        changedBy: { select: { displayName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.meetingSuggestion.findMany({
      include: {
        submittedBy: { select: { displayName: true } },
        meeting: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <AdminHeader displayName={actor.displayName} role={actor.role} />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Trusted Servant Directory Management
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Admins &amp; Secretaries can create, edit, verify, and delete all meetings, contacts,
            Loners, Al-Anon, and hometowns.
          </p>
        </div>

        <MeetingManagerClient
          meetings={meetings}
          contacts={contacts}
          regions={regions}
          zoomApiConfigured={await isZoomApiConfigured()}
          teamsApiConfigured={await isTeamsApiConfigured()}
          auditLogs={logs.map((l) => ({
            id: l.id,
            meetingId: l.meetingId,
            action: l.action,
            createdAt: l.createdAt.toISOString(),
            meetingTitle: l.meeting.title,
            changedByName: l.changedBy.displayName,
          }))}
          suggestions={suggestions.map((s) => ({
            id: s.id,
            note: s.note,
            proposedDataJson: s.proposedDataJson,
            status: s.status,
            submittedByName: s.submittedBy.displayName,
            meetingTitle: s.meeting?.title ?? null,
          }))}
        />
      </main>
    </div>
  );
}
