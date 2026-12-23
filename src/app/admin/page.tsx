"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Globe,
  KeyRound,
  Mail,
  MapPin,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { AdminHeader } from "@/components/AdminHeader";
import { AdminBirthdaysSection } from "@/components/AdminBirthdaysSection";
import { useLanguage } from "@/components/LanguageProvider";

interface AdminUserRow {
  id: string;
  email: string;
  displayName: string;
  role: "ADMIN" | "SECRETARY" | "MEMBER";
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  assignedCity: string | null;
  homeGroup?: string | null;
  createdAt?: string;
}

interface ReportRow {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: string;
  createdAt?: string;
  reporter: { displayName: string };
}

interface ListingReportRow {
  id: string;
  targetType: "MEETING" | "CONTACT";
  targetId: string;
  reason: string;
  status?: string;
  createdAt?: string;
}

interface InquiryRow {
  id: string;
  name: string;
  email: string;
  region: string;
  message: string;
  status?: string;
  createdAt: string;
}

interface LanguageRow {
  id: string;
  name: string;
  slug: string;
  count?: number;
}

interface RegionRow {
  id: string;
  name: string;
  slug: string;
  isBuiltIn?: boolean;
  count?: number;
}

interface AuditLogRow {
  id: string;
  actorName: string;
  action: string;
  createdAt: string;
}

interface ConfirmModalState {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  showReasonInput?: boolean;
  onConfirm: (reason?: string) => Promise<void>;
}

const btnPrimary =
  "inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50";
const btnOutline =
  "inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0] disabled:cursor-not-allowed disabled:opacity-50";
const btnDanger =
  "inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50";

export default function AdminPage() {
  const router = useRouter();
  const [currentUserId, setCurrentUserId] = useState("");
  const [currentUserRole, setCurrentUserRole] = useState<"ADMIN" | "SECRETARY" | "MEMBER">("ADMIN");
  const [currentUserName, setCurrentUserName] = useState("");
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [listingReports, setListingReports] = useState<ListingReportRow[]>([]);
  const [hiddenMeetings, setHiddenMeetings] = useState<{ id: string; title: string; city: string }[]>([]);
  const [hiddenContacts, setHiddenContacts] = useState<{ id: string; firstName: string; region: string }[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [languages, setLanguages] = useState<LanguageRow[]>([]);
  const [regions, setRegions] = useState<RegionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [integrations, setIntegrations] = useState({ maps: false, zoom: false, teams: false });

  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const [modalReason, setModalReason] = useState("");

  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "SUSPENDED" | "TRUSTED">("ALL");
  const [userLimit, setUserLimit] = useState(20);

  const [reportTab, setReportTab] = useState<"OPEN" | "RESOLVED">("OPEN");
  const [listingTab, setListingTab] = useState<"OPEN" | "RESOLVED">("OPEN");
  const [inquiryTab, setInquiryTab] = useState<"OPEN" | "HANDLED">("OPEN");
  const [handledInquiryIds, setHandledInquiryIds] = useState<Record<string, boolean>>({});
  const [newLangName, setNewLangName] = useState("");

  // Collapsible secondary/empty sections (collapsed by default)
  const [openSections, setOpenSections] = useState({
    reports: false,
    listings: false,
    inquiries: false,
    languages: false,
    regions: false,
    audit: false,
  });

  function toggleSection(key: keyof typeof openSections) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function loadAll() {
    const [uRes, rRes, lRes, iRes, langRes, regRes, auditRes, mapsRes, vcRes] = await Promise.all([
      fetch("/api/admin/users"),
      fetch("/api/admin/reports"),
      fetch("/api/admin/listings"),
      fetch("/api/admin/inquiries"),
      fetch("/api/languages?withCounts=1"),
      fetch("/api/regions?withCounts=1"),
      fetch("/api/admin/audit"),
      fetch("/api/public/maps-config"),
      fetch("/api/admin/settings/video-conferencing"),
    ]);

    if (uRes.status === 401 || uRes.status === 403) {
      router.push("/community");
      return;
    }

    const uData = (await uRes.json()) as {
      currentUserId?: string;
      currentUserRole?: "ADMIN" | "SECRETARY" | "MEMBER";
      currentUserName?: string;
      users?: AdminUserRow[];
    };
    const rData = (await rRes.json()) as { reports?: ReportRow[] };
    const lData = (await lRes.json()) as {
      reports?: ListingReportRow[];
      hiddenMeetings?: { id: string; title: string; city: string }[];
      hiddenContacts?: { id: string; firstName: string; region: string }[];
    };
    const iData = (await iRes.json()) as { inquiries?: InquiryRow[] };
    const langData = langRes.ok ? ((await langRes.json()) as { languages?: LanguageRow[] }) : { languages: [] };
    const regData = regRes.ok ? ((await regRes.json()) as { regions?: RegionRow[] }) : { regions: [] };
    const auditData = auditRes.ok ? ((await auditRes.json()) as { logs?: AuditLogRow[] }) : { logs: [] };
    const mapsData = mapsRes.ok ? ((await mapsRes.json()) as { configured?: boolean }) : { configured: false };
    const vcData = vcRes.ok
      ? ((await vcRes.json()) as { zoom?: { configured?: boolean }; teams?: { configured?: boolean } })
      : {};

    setCurrentUserId(uData.currentUserId ?? "");
    setCurrentUserRole(uData.currentUserRole ?? "ADMIN");
    setCurrentUserName(uData.currentUserName ?? "");
    setUsers(uData.users ?? []);
    setReports(rData.reports ?? []);
    setListingReports(lData.reports ?? []);
    setHiddenMeetings(lData.hiddenMeetings ?? []);
    setHiddenContacts(lData.hiddenContacts ?? []);
    setInquiries(iData.inquiries ?? []);
    const openRep = (rData.reports ?? []).filter((r) => r.status === "OPEN").length;
    const openList =
      (lData.reports ?? []).length + (lData.hiddenMeetings ?? []).length + (lData.hiddenContacts ?? []).length;
    const openInq = (iData.inquiries ?? []).length;
    setOpenSections((prev) => ({
      ...prev,
      reports: prev.reports || openRep > 0,
      listings: prev.listings || openList > 0,
      inquiries: prev.inquiries || openInq > 0,
    }));
    setLanguages(langData.languages ?? []);
    setRegions(regData.regions ?? []);
    setAuditLogs(auditData.logs ?? []);
    setIntegrations({
      maps: Boolean(mapsData.configured),
      zoom: Boolean(vcData.zoom?.configured),
      teams: Boolean(vcData.teams?.configured),
    });
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateUser(userId: string, patch: Record<string, unknown>, successText: string) {
    setBusyId(userId);
    setBanner(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusyId(null);
    if (!res.ok) {
      setBanner({ ok: false, text: data.error || "Failed to update member." });
      return;
    }
    setBanner({ ok: true, text: successText });
    await loadAll();
  }

  async function rejectUser(userId: string, displayName: string) {
    setBusyId(userId);
    setBanner(null);
    const res = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusyId(null);
    if (!res.ok) {
      setBanner({ ok: false, text: data.error || "Failed to reject account." });
      return;
    }
    setBanner({ ok: true, text: `Rejected and removed ${displayName}.` });
    await loadAll();
  }

  async function addLanguage(e: React.FormEvent) {
    e.preventDefault();
    if (!newLangName.trim()) return;
    setBanner(null);
    const res = await fetch("/api/languages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newLangName.trim() }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; language?: { name: string } };
    if (!res.ok) {
      setBanner({ ok: false, text: data.error || "Could not add language." });
      return;
    }
    setNewLangName("");
    setBanner({ ok: true, text: `Added language: ${data.language?.name ?? newLangName.trim()}` });
    await loadAll();
  }

  async function deleteLanguage(id: string, name: string) {
    const res = await fetch(`/api/languages/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setBanner({ ok: false, text: data.error || `Could not delete ${name}.` });
      return;
    }
    setBanner({ ok: true, text: `Removed spoken language: ${name}.` });
    await loadAll();
  }

  async function deleteRegion(id: string, name: string) {
    const res = await fetch(`/api/regions/${id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setBanner({ ok: false, text: data.error || `Could not delete ${name}.` });
      return;
    }
    setBanner({ ok: true, text: `Removed hometown: ${name}.` });
    await loadAll();
  }

  async function handleReportAction(reportId: string, status: "RESOLVED" | "DISMISSED") {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    if (res.ok) {
      setBanner({ ok: true, text: `Moderation report marked as ${status.toLowerCase()}.` });
      await loadAll();
    }
  }

  async function handleListingAction(action: string, payload: Record<string, unknown>, label: string) {
    const res = await fetch("/api/admin/listings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    if (res.ok) {
      setBanner({ ok: true, text: label });
      await loadAll();
    }
  }

  async function deleteInquiry(id: string) {
    const res = await fetch("/api/admin/inquiries", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setBanner({ ok: true, text: "Inquiry deleted." });
      await loadAll();
    }
  }

  const pendingCount = useMemo(() => users.filter((u) => u.status === "PENDING").length, [users]);
  const openReports = useMemo(() => reports.filter((r) => r.status === "OPEN"), [reports]);
  const resolvedReports = useMemo(() => reports.filter((r) => r.status !== "OPEN"), [reports]);
  const openListingCount = listingReports.length + hiddenMeetings.length + hiddenContacts.length;
  const openInquiries = useMemo(
    () => inquiries.filter((i) => !handledInquiryIds[i.id] && i.status !== "HANDLED"),
    [inquiries, handledInquiryIds]
  );
  const handledInquiries = useMemo(
    () => inquiries.filter((i) => handledInquiryIds[i.id] || i.status === "HANDLED"),
    [inquiries, handledInquiryIds]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const list = users.filter((u) => {
      if (userFilter === "PENDING" && u.status !== "PENDING") return false;
      if (userFilter === "APPROVED" && u.status !== "APPROVED") return false;
      if (userFilter === "SUSPENDED" && u.status !== "SUSPENDED") return false;
      if (userFilter === "TRUSTED" && u.role !== "ADMIN" && u.role !== "SECRETARY") return false;
      if (q && !u.displayName.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (a.status === "PENDING" && b.status !== "PENDING") return -1;
      if (a.status !== "PENDING" && b.status === "PENDING") return 1;
      return 0;
    });
  }, [users, userSearch, userFilter]);

  const { t } = useLanguage();
  const customRegions = useMemo(() => regions.filter((r) => !r.isBuiltIn), [regions]);
  const cardCls = "rounded-xl border border-slate-200 bg-white p-4 sm:p-5";

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <AdminHeader role={currentUserRole} displayName={currentUserName} />

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1f1f1f]">{t.admin.title}</h1>
          <p className="text-xs text-[#444746]">{t.admin.subtitle}</p>
        </div>

        {banner && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              banner.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss message">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Compact 4-Card Single-Line Metric Strip */}
        <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <a
            href="#members-section"
            className={`flex items-center justify-between rounded-xl border bg-white px-3.5 py-2.5 text-xs transition hover:border-[#0b57d0] ${
              pendingCount > 0 ? "border-amber-300 bg-amber-50/40" : "border-slate-200"
            }`}
          >
            <span className="flex items-center gap-1.5 font-medium text-[#444746]">
              <Users className="h-3.5 w-3.5 text-[#0b57d0]" /> {t.admin.pending}
            </span>
            <strong className={`text-sm font-bold ${pendingCount > 0 ? "text-amber-700" : "text-[#1f1f1f]"}`}>
              {pendingCount}
            </strong>
          </a>

          <a
            href="#reports-section"
            onClick={() => setOpenSections((p) => ({ ...p, reports: true, listings: true }))}
            className={`flex items-center justify-between rounded-xl border bg-white px-3.5 py-2.5 text-xs transition hover:border-[#0b57d0] ${
              openReports.length + openListingCount > 0 ? "border-rose-300 bg-rose-50/40" : "border-slate-200"
            }`}
          >
            <span className="flex items-center gap-1.5 font-medium text-[#444746]">
              <ShieldAlert className="h-3.5 w-3.5 text-rose-600" /> {t.admin.reports}
            </span>
            <strong
              className={`text-sm font-bold ${
                openReports.length + openListingCount > 0 ? "text-rose-700" : "text-[#1f1f1f]"
              }`}
            >
              {openReports.length + openListingCount}
            </strong>
          </a>

          <a
            href="#inquiries-section"
            onClick={() => setOpenSections((p) => ({ ...p, inquiries: true }))}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs transition hover:border-[#0b57d0]"
          >
            <span className="flex items-center gap-1.5 font-medium text-[#444746]">
              <Mail className="h-3.5 w-3.5 text-[#0b57d0]" /> {t.admin.inquiries}
            </span>
            <strong className="text-sm font-bold text-[#1f1f1f]">{openInquiries.length}</strong>
          </a>

          <Link
            href={currentUserRole === "ADMIN" ? "/admin/api-keys" : "/dashboard/meetings"}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs transition hover:border-[#0b57d0]"
          >
            <span className="flex items-center gap-1.5 font-medium text-[#444746]">
              <KeyRound className="h-3.5 w-3.5 text-[#0b57d0]" /> {t.admin.integrations}
            </span>
            <strong className={`text-xs font-semibold ${integrations.maps ? "text-emerald-700" : "text-slate-500"}`}>
              {integrations.maps ? "Maps OK" : "Not Set"}
            </strong>
          </Link>
        </section>

        {/* Members & Trusted Servant Roles (Open by default) */}
        <section id="members-section" className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[#1f1f1f] sm:text-base">
              Members &amp; Trusted Servant Roles ({filteredUsers.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name or email..."
                className="w-full rounded-lg border border-slate-200 bg-[#f8f9fa] py-1.5 pl-9 pr-3 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", "All"],
                ["PENDING", `Pending (${pendingCount})`],
                ["APPROVED", "Approved"],
                ["SUSPENDED", "Suspended"],
                ["TRUSTED", "Trusted Servants"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setUserFilter(key)}
                className={`inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  userFilter === key
                    ? "bg-[#0b57d0] text-white"
                    : "border border-slate-200 bg-white text-[#444746] hover:border-[#0b57d0]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {filteredUsers.slice(0, userLimit).map((u) => {
              const isSelf = u.id === currentUserId;
              const isBusy = busyId === u.id;
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-2.5 py-2.5 text-xs md:flex-row md:items-center md:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[#1f1f1f]">{u.displayName}</span>
                      {isSelf && (
                        <span className="rounded-md bg-[#e8f0fe] px-2 py-0.5 text-[10px] font-bold text-[#0b57d0]">
                          You
                        </span>
                      )}
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          u.status === "PENDING"
                            ? "bg-amber-100 text-amber-800"
                            : u.status === "SUSPENDED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {u.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#444746]">
                      {u.email}
                      {u.homeGroup ? ` · Home Group: ${u.homeGroup}` : ""}
                      {u.createdAt ? ` · Joined ${new Date(u.createdAt).toLocaleDateString()}` : ""}
                    </p>
                    {isSelf && (
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        Cannot suspend or demote your own account
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Role for ${u.displayName}`}
                      value={u.role}
                      disabled={isSelf || isBusy}
                      onChange={(e) => {
                        const nextRole = e.target.value as AdminUserRow["role"];
                        setConfirmModal({
                          title: "Change Member Role",
                          body: `Change ${u.displayName}'s role from ${u.role} to ${nextRole}?`,
                          confirmLabel: `Set ${nextRole}`,
                          danger: nextRole === "ADMIN",
                          onConfirm: async () => {
                            await updateUser(u.id, { role: nextRole }, `Updated ${u.displayName} to ${nextRole}.`);
                          },
                        });
                      }}
                      className="w-fit rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1f1f1f] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="MEMBER">MEMBER</option>
                      <option value="SECRETARY">SECRETARY</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>

                    {u.status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateUser(u.id, { status: "APPROVED" }, `Approved ${u.displayName}.`)}
                          className={btnPrimary}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmModal({
                              title: "Reject Pending Account",
                              body: `Reject and remove ${u.displayName}'s pending registration?`,
                              confirmLabel: "Reject",
                              danger: true,
                              onConfirm: async () => {
                                await rejectUser(u.id, u.displayName);
                              },
                            })
                          }
                          className={btnDanger}
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {u.status === "APPROVED" && (
                      <button
                        type="button"
                        disabled={isSelf || isBusy}
                        onClick={() =>
                          setConfirmModal({
                            title: "Suspend Member",
                            body: `Suspend ${u.displayName}? They will not be able to sign in until unsuspended.`,
                            confirmLabel: "Suspend",
                            danger: true,
                            showReasonInput: true,
                            onConfirm: async (reason) => {
                              await updateUser(
                                u.id,
                                { status: "SUSPENDED", reason },
                                `Suspended ${u.displayName}.`
                              );
                            },
                          })
                        }
                        className={btnOutline}
                      >
                        Suspend
                      </button>
                    )}

                    {u.status === "SUSPENDED" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setConfirmModal({
                            title: "Unsuspend Member",
                            body: `Reactivate ${u.displayName}'s account?`,
                            confirmLabel: "Unsuspend",
                            onConfirm: async () => {
                              await updateUser(u.id, { status: "APPROVED" }, `Reactivated ${u.displayName}.`);
                            },
                          })
                        }
                        className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        Unsuspend
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {filteredUsers.length === 0 && (
              <p className="py-6 text-center text-xs text-[#444746]">No members match your current filter.</p>
            )}
          </div>

          {filteredUsers.length > userLimit && (
            <div className="mt-3 text-center">
              <button type="button" onClick={() => setUserLimit((n) => n + 20)} className={btnOutline}>
                Load more ({filteredUsers.length - userLimit} remaining)
              </button>
            </div>
          )}
        </section>

        {/* Collapsible Moderation Reports */}
        <section id="reports-section" className={cardCls}>
          <button
            type="button"
            onClick={() => toggleSection("reports")}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-sm font-bold text-[#1f1f1f]">Moderation Reports ({openReports.length})</span>
            {openSections.reports ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>
          {openSections.reports && (
            <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
              <div className="flex gap-1.5">
                {(["OPEN", "RESOLVED"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setReportTab(t)}
                    className={`inline-flex w-fit items-center rounded-lg px-3 py-1 text-xs font-semibold ${
                      reportTab === t ? "bg-[#0b57d0] text-white" : "bg-slate-100 text-[#444746]"
                    }`}
                  >
                    {t === "OPEN" ? `Open (${openReports.length})` : `Resolved (${resolvedReports.length})`}
                  </button>
                ))}
              </div>
              {(reportTab === "OPEN" ? openReports : resolvedReports).map((r) => (
                <div key={r.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1f1f1f]">
                      {r.targetType} · Reported by {r.reporter.displayName}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}
                    </span>
                  </div>
                  <p className="mt-1 text-[#444746]">{r.reason}</p>
                  {r.status === "OPEN" && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleReportAction(r.id, "RESOLVED")} className={btnPrimary}>
                        Resolve
                      </button>
                      <button type="button" onClick={() => handleReportAction(r.id, "DISMISSED")} className={btnOutline}>
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {(reportTab === "OPEN" ? openReports : resolvedReports).length === 0 && (
                <p className="py-2 text-xs text-[#444746]">All caught up — no {reportTab.toLowerCase()} moderation reports.</p>
              )}
            </div>
          )}
        </section>

        {/* Collapsible Directory Listing Reports & Auto-Hidden */}
        <section className={cardCls}>
          <button
            type="button"
            onClick={() => toggleSection("listings")}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-sm font-bold text-[#1f1f1f]">
              Directory Listing Reports &amp; Auto-Hidden ({openListingCount})
            </span>
            {openSections.listings ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>
          {openSections.listings && (
            <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
              <div className="flex gap-1.5">
                {(["OPEN", "RESOLVED"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setListingTab(t)}
                    className={`inline-flex w-fit items-center rounded-lg px-3 py-1 text-xs font-semibold ${
                      listingTab === t ? "bg-[#0b57d0] text-white" : "bg-slate-100 text-[#444746]"
                    }`}
                  >
                    {t === "OPEN" ? `Open (${openListingCount})` : "Resolved (0)"}
                  </button>
                ))}
              </div>
              {listingTab === "OPEN" ? (
                <>
                  {hiddenMeetings.map((m) => (
                    <div key={m.id} className="rounded-lg border border-amber-200 bg-amber-50/40 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1f1f1f]">
                          Meeting: {m.title} ({m.city})
                        </span>
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Auto-Hidden
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleListingAction("RESTORE_MEETING", { targetId: m.id }, `Restored meeting: ${m.title}`)}
                          className={btnPrimary}
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmModal({
                              title: "Delete Meeting Listing",
                              body: `Permanently delete "${m.title}"?`,
                              confirmLabel: "Delete Listing",
                              danger: true,
                              onConfirm: async () => {
                                await handleListingAction("DELETE_MEETING", { targetId: m.id }, `Deleted meeting: ${m.title}`);
                              },
                            })
                          }
                          className={btnDanger}
                        >
                          Delete Listing
                        </button>
                      </div>
                    </div>
                  ))}
                  {hiddenContacts.map((c) => (
                    <div key={c.id} className="rounded-lg border border-amber-200 bg-amber-50/40 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1f1f1f]">
                          Contact: {c.firstName} ({c.region})
                        </span>
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Auto-Hidden
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleListingAction("RESTORE_CONTACT", { targetId: c.id }, `Restored contact: ${c.firstName}`)}
                          className={btnPrimary}
                        >
                          Restore
                        </button>
                      </div>
                    </div>
                  ))}
                  {listingReports.map((lr) => (
                    <div key={lr.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                      <p className="font-semibold text-[#1f1f1f]">
                        {lr.targetType} ({lr.targetId})
                      </p>
                      <p className="mt-1 text-[#444746]">{lr.reason}</p>
                    </div>
                  ))}
                  {openListingCount === 0 && (
                    <p className="py-2 text-xs text-[#444746]">All caught up — no open listing reports or auto-hidden items.</p>
                  )}
                </>
              ) : (
                <p className="py-2 text-xs text-[#444746]">Resolved listing reports are archived automatically.</p>
              )}
            </div>
          )}
        </section>

        {/* Collapsible Newcomer Inquiries */}
        <section id="inquiries-section" className={cardCls}>
          <button
            type="button"
            onClick={() => toggleSection("inquiries")}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-sm font-bold text-[#1f1f1f]">Newcomer Inquiries ({openInquiries.length})</span>
            {openSections.inquiries ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>
          {openSections.inquiries && (
            <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
              <div className="flex gap-1.5">
                {(["OPEN", "HANDLED"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setInquiryTab(t)}
                    className={`inline-flex w-fit items-center rounded-lg px-3 py-1 text-xs font-semibold ${
                      inquiryTab === t ? "bg-[#0b57d0] text-white" : "bg-slate-100 text-[#444746]"
                    }`}
                  >
                    {t === "OPEN" ? `Open (${openInquiries.length})` : `Handled (${handledInquiries.length})`}
                  </button>
                ))}
              </div>
              {(inquiryTab === "OPEN" ? openInquiries : handledInquiries).map((inq) => (
                <div key={inq.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#1f1f1f]">
                      {inq.name} · {inq.email} ({inq.region})
                    </span>
                    <span className="text-[11px] text-slate-400">{new Date(inq.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-[#444746]">{inq.message}</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setHandledInquiryIds((prev) => ({ ...prev, [inq.id]: !prev[inq.id] }))}
                      className={btnOutline}
                    >
                      {handledInquiryIds[inq.id] ? "Reopen" : "Mark as Handled"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmModal({
                          title: "Delete Inquiry",
                          body: `Delete newcomer inquiry from ${inq.name}?`,
                          confirmLabel: "Delete",
                          danger: true,
                          onConfirm: async () => {
                            await deleteInquiry(inq.id);
                          },
                        })
                      }
                      className={btnDanger}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {(inquiryTab === "OPEN" ? openInquiries : handledInquiries).length === 0 && (
                <p className="py-2 text-xs text-[#444746]">All caught up — no {inquiryTab.toLowerCase()} newcomer inquiries.</p>
              )}
            </div>
          )}
        </section>

        {/* Collapsible Spoken Languages & Hometowns */}
        <section className={cardCls}>
          <button
            type="button"
            onClick={() => toggleSection("languages")}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-sm font-bold text-[#1f1f1f]">
              <Globe className="h-4 w-4 text-[#0b57d0]" /> Spoken Languages ({languages.length})
            </span>
            {openSections.languages ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>
          {openSections.languages && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <form onSubmit={addLanguage} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newLangName}
                  onChange={(e) => setNewLangName(e.target.value)}
                  placeholder="Add language (e.g. Arabic)"
                  className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-[#f8f9fa] px-3 py-1.5 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
                />
                <button type="submit" className={btnPrimary}>
                  Add
                </button>
              </form>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {languages.map((l) => (
                  <span
                    key={l.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#f8f9fa] px-2.5 py-1 text-xs font-medium text-[#1f1f1f]"
                  >
                    <span>
                      {l.name} <span className="text-[#444746]">({l.count ?? 0})</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete ${l.name}`}
                      onClick={() =>
                        setConfirmModal({
                          title: `Delete Language "${l.name}"`,
                          body:
                            (l.count ?? 0) > 0
                              ? `${l.count} profile(s)/listing(s) currently reference "${l.name}". Deleting it will detach it safely.`
                              : `Delete "${l.name}" from spoken languages?`,
                          confirmLabel: "Delete Language",
                          danger: true,
                          onConfirm: async () => {
                            await deleteLanguage(l.id, l.name);
                          },
                        })
                      }
                      className="rounded px-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={cardCls}>
          <button
            type="button"
            onClick={() => toggleSection("regions")}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-sm font-bold text-[#1f1f1f]">
              <MapPin className="h-4 w-4 text-[#0b57d0]" /> Hometowns / Cities ({customRegions.length} custom)
            </span>
            {openSections.regions ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>
          {openSections.regions && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
              {customRegions.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#f8f9fa] px-2.5 py-1 text-xs font-medium text-[#1f1f1f]"
                >
                  <span>
                    {r.name} <span className="text-[#444746]">({r.count ?? 0})</span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete ${r.name}`}
                    onClick={() =>
                      setConfirmModal({
                        title: `Delete Hometown "${r.name}"`,
                        body:
                          (r.count ?? 0) > 0
                            ? `${r.count} active meeting(s)/contact(s) currently use "${r.name}". Remove it anyway?`
                            : `Delete custom hometown "${r.name}"?`,
                        confirmLabel: "Delete Hometown",
                        danger: true,
                        onConfirm: async () => {
                          await deleteRegion(r.id, r.name);
                        },
                      })
                    }
                    className="rounded px-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
              {customRegions.length === 0 && (
                <p className="py-1 text-xs text-[#444746]">No custom hometowns added yet.</p>
              )}
            </div>
          )}
        </section>

        <AdminBirthdaysSection onAuditRefresh={loadAll} />

        {/* Collapsible Recent Admin Activity */}
        <section className={cardCls}>
          <button
            type="button"
            onClick={() => toggleSection("audit")}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-sm font-bold text-[#1f1f1f]">
              <CheckCircle2 className="h-4 w-4 text-[#0b57d0]" /> Recent Admin Activity ({auditLogs.length})
            </span>
            {openSections.audit ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>
          {openSections.audit && (
            <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100 pt-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <span className="text-[#1f1f1f]">
                    <strong className="font-semibold">{log.actorName}</strong>: {log.action}
                  </span>
                  <span className="text-[11px] text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              ))}
              {auditLogs.length === 0 && <p className="py-2 text-xs text-[#444746]">No admin activity recorded yet.</p>}
            </div>
          )}
        </section>
      </main>

      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${confirmModal.danger ? "text-rose-600" : "text-[#0b57d0]"}`} />
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#1f1f1f]">{confirmModal.title}</h3>
                <p className="mt-1 text-xs text-[#444746]">{confirmModal.body}</p>
                {confirmModal.showReasonInput && (
                  <input
                    type="text"
                    value={modalReason}
                    onChange={(e) => setModalReason(e.target.value)}
                    placeholder="Optional internal reason note..."
                    className="mt-3 w-full rounded-lg border border-slate-200 bg-[#f8f9fa] px-3 py-2 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
                  />
                )}
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  setModalReason("");
                }}
                className={btnOutline}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  const reason = modalReason;
                  setConfirmModal(null);
                  setModalReason("");
                  await fn(reason);
                }}
                className={`inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold text-white ${
                  confirmModal.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-[#0b57d0] hover:bg-[#0842a0]"
                }`}
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
