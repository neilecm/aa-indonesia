"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Cake, ChevronDown, ChevronUp, Plus, Search, X } from "lucide-react";

interface AdminBirthdayRecord {
  id: string;
  displayName: string;
  sobrietyDateIso: string;
  availableToSponsor: boolean;
  homeGroup: string | null;
  daysSober: number;
  durationLabel: string;
  upcomingThisMonth: boolean;
}

const btnPrimary =
  "inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50";
const btnOutline =
  "inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]";
const btnDanger =
  "inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50";

export function AdminBirthdaysSection({ onAuditRefresh }: { onAuditRefresh?: () => void }) {
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState<AdminBirthdayRecord[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "UPCOMING" | "SPONSORS">("ALL");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [sobrietyStartDate, setSobrietyStartDate] = useState("");
  const [availableToSponsor, setAvailableToSponsor] = useState(false);
  const [homeGroup, setHomeGroup] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<AdminBirthdayRecord | null>(null);

  async function loadBirthdays() {
    const res = await fetch("/api/admin/birthdays");
    if (res.ok) {
      const data = (await res.json()) as { records?: AdminBirthdayRecord[] };
      setRecords(data.records ?? []);
    }
  }

  useEffect(() => {
    loadBirthdays();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filter === "UPCOMING" && !r.upcomingThisMonth) return false;
      if (filter === "SPONSORS" && !r.availableToSponsor) return false;
      if (
        q &&
        !r.displayName.toLowerCase().includes(q) &&
        !r.sobrietyDateIso.includes(q) &&
        !(r.homeGroup && r.homeGroup.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [records, search, filter]);

  function openAdd() {
    setEditingId(null);
    setDisplayName("");
    setSobrietyStartDate("");
    setAvailableToSponsor(false);
    setHomeGroup("");
    setModalOpen(true);
  }

  function openEdit(r: AdminBirthdayRecord) {
    setEditingId(r.id);
    setDisplayName(r.displayName);
    setSobrietyStartDate(r.sobrietyDateIso);
    setAvailableToSponsor(r.availableToSponsor);
    setHomeGroup(r.homeGroup ?? "");
    setModalOpen(true);
  }

  async function saveRecord(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const payload = {
      displayName: displayName.trim(),
      sobrietyStartDate,
      availableToSponsor,
      homeGroup: homeGroup.trim() || null,
    };
    const res = editingId
      ? await fetch(`/api/admin/birthdays/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/admin/birthdays", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setSaving(false);
    if (!res.ok) {
      setMsg({ ok: false, text: data.error || "Failed to save record." });
      return;
    }
    setModalOpen(false);
    setMsg({ ok: true, text: editingId ? `Updated ${displayName}.` : `Added ${displayName}.` });
    await loadBirthdays();
    onAuditRefresh?.();
  }

  async function toggleSponsor(r: AdminBirthdayRecord) {
    const res = await fetch(`/api/admin/birthdays/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ availableToSponsor: !r.availableToSponsor }),
    });
    if (res.ok) {
      await loadBirthdays();
      onAuditRefresh?.();
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/birthdays/${deleteTarget.id}`, { method: "DELETE" });
    const targetName = deleteTarget.displayName;
    setDeleteTarget(null);
    if (res.ok) {
      setMsg({ ok: true, text: `Deleted ${targetName}.` });
      await loadBirthdays();
      onAuditRefresh?.();
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="flex items-center gap-2 text-sm font-bold text-[#1f1f1f]">
          <Cake className="h-4 w-4 text-[#0b57d0]" /> Birthdays &amp; Sponsors ({records.length})
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
      </button>

      {open && (
        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
          {msg && (
            <div
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium ${
                msg.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              <span>{msg.text}</span>
              <button type="button" onClick={() => setMsg(null)}>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={openAdd} className={btnPrimary}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add Member
            </button>
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or date..."
                className="w-full rounded-lg border border-slate-200 bg-[#f8f9fa] py-1.5 pl-8 pr-3 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", `All (${records.length})`],
                ["UPCOMING", "Upcoming This Month"],
                ["SPONSORS", "Available to Sponsor"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`inline-flex w-fit items-center rounded-lg px-3 py-1 text-xs font-semibold ${
                  filter === k
                    ? "bg-[#0b57d0] text-white"
                    : "border border-slate-200 bg-white text-[#444746] hover:border-[#0b57d0]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <div key={r.id} className="flex flex-col gap-2 py-2.5 text-xs md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#1f1f1f]">{r.displayName}</span>
                    {r.availableToSponsor && (
                      <span className="rounded-md bg-[#e8f0fe] px-2 py-0.5 text-[10px] font-semibold text-[#0b57d0]">
                        Sponsor
                      </span>
                    )}
                    {r.upcomingThisMonth && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        Upcoming
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#444746]">
                    {r.sobrietyDateIso} · {r.durationLabel} ({r.daysSober.toLocaleString()} days)
                    {r.homeGroup ? ` · ${r.homeGroup}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => toggleSponsor(r)} className={btnOutline}>
                    {r.availableToSponsor ? "Unset Sponsor" : "Mark Sponsor"}
                  </button>
                  <button type="button" onClick={() => openEdit(r)} className={btnOutline}>
                    Edit
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(r)} className={btnDanger}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <p className="py-4 text-center text-xs text-[#444746]">No matching records.</p>}
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={saveRecord} className="w-full max-w-md space-y-3 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1f1f1f]">
                {editingId ? "Edit Sobriety Record" : "Add Sobriety Record"}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#444746]">Display Name *</label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ash B"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#444746]">Sobriety Start Date *</label>
              <input
                required
                type="date"
                value={sobrietyStartDate}
                onChange={(e) => setSobrietyStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#444746]">Home Group (optional)</label>
              <input
                value={homeGroup}
                onChange={(e) => setHomeGroup(e.target.value)}
                placeholder="e.g. Kemang Big Book"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-[#1f1f1f]">
              <input
                type="checkbox"
                checked={availableToSponsor}
                onChange={(e) => setAvailableToSponsor(e.target.checked)}
              />
              Available to sponsor other members
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnOutline}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? "Saving..." : editingId ? "Save Changes" : "Add Member"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h3 className="text-sm font-bold text-[#1f1f1f]">Delete Sobriety Record</h3>
                <p className="mt-1 text-xs text-[#444746]">
                  Remove <strong>{deleteTarget.displayName}</strong> ({deleteTarget.sobrietyDateIso}) from Birthdays &amp; Sponsors?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className={btnOutline}>
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="inline-flex w-fit shrink-0 items-center rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
