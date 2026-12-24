"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Lock, Users } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

interface DailyEntry {
  id: string;
  dateKey: string;
  items: string[];
  isPublic: boolean;
  createdAt?: string;
}

interface FellowshipEntry {
  id: string;
  displayName: string;
  dateKey: string;
  items: string[];
}

export function DailyGratitudeCard() {
  const { locale } = useLanguage();
  const isId = locale === "id";

  const [tab, setTab] = useState<"mine" | "fellowship">("mine");
  const [loading, setLoading] = useState(true);
  const [todayKey, setTodayKey] = useState("");
  const [todayEntries, setTodayEntries] = useState<DailyEntry[]>([]);
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState<DailyEntry[]>([]);
  const [fellowship, setFellowship] = useState<FellowshipEntry[]>([]);

  const [showAddForm, setShowAddForm] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [item1, setItem1] = useState("");
  const [item2, setItem2] = useState("");
  const [item3, setItem3] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [busyEntryId, setBusyEntryId] = useState<string | null>(null);
  const [entryError, setEntryError] = useState<Record<string, string>>({});
  const [showPast, setShowPast] = useState(false);

  async function load() {
    const res = await fetch("/api/community/gratitude", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        todayKey: string;
        todayEntries?: DailyEntry[];
        todayEntry?: DailyEntry | null;
        streak: number;
        history: DailyEntry[];
        fellowship: FellowshipEntry[];
      };
      const nextToday = data.todayEntries ?? (data.todayEntry ? [data.todayEntry] : []);
      setTodayKey(data.todayKey);
      setTodayEntries(nextToday);
      setStreak(data.streak);
      setHistory(data.history ?? []);
      setFellowship(data.fellowship ?? []);
      if (nextToday.length === 0) {
        setShowAddForm(true);
      } else {
        setShowAddForm(false);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openAddForm() {
    setEditingId(null);
    setItem1("");
    setItem2("");
    setItem3("");
    setIsPublic(false);
    setError("");
    setShowAddForm(true);
  }

  function startEdit(entry: DailyEntry) {
    setShowAddForm(true);
    setEditingId(entry.id);
    setItem1(entry.items[0] ?? "");
    setItem2(entry.items[1] ?? "");
    setItem3(entry.items[2] ?? "");
    setIsPublic(entry.isPublic);
    setError("");
  }

  function cancelForm() {
    if (saving) return;
    setEditingId(null);
    setItem1("");
    setItem2("");
    setItem3("");
    setIsPublic(false);
    setError("");
    setShowAddForm(todayEntries.length === 0);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const items = [item1, item2, item3].map((s) => s.trim()).filter(Boolean);
    if (items.length === 0) {
      setError(isId ? "Isi minimal 1 hal yang Anda syukuri." : "Please enter at least 1 gratitude item.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const url = editingId ? `/api/community/gratitude/${editingId}` : "/api/community/gratitude";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, isPublic }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setError(d.error || (isId ? "Gagal menyimpan." : "Failed to save."));
        return;
      }
      setEditingId(null);
      setItem1("");
      setItem2("");
      setItem3("");
      setIsPublic(false);
      await load();
    } catch {
      setError(isId ? "Gagal menyimpan." : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisibility(entry: DailyEntry) {
    if (busyEntryId === entry.id) return;
    setEntryError((prev) => ({ ...prev, [entry.id]: "" }));
    setBusyEntryId(entry.id);
    try {
      const res = await fetch(`/api/community/gratitude/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: !entry.isPublic }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setEntryError((prev) => ({
          ...prev,
          [entry.id]: d.error || (isId ? "Gagal mengubah visibilitas." : "Failed to update visibility."),
        }));
        return;
      }
      await load();
    } catch {
      setEntryError((prev) => ({
        ...prev,
        [entry.id]: isId ? "Gagal mengubah visibilitas." : "Failed to update visibility.",
      }));
    } finally {
      setBusyEntryId(null);
    }
  }

  async function handleDelete(id: string) {
    if (busyEntryId === id) return;
    const confirmMsg = isId
      ? "Hapus catatan syukur ini secara permanen?"
      : "Delete this gratitude entry permanently?";
    if (!window.confirm(confirmMsg)) return;
    setEntryError((prev) => ({ ...prev, [id]: "" }));
    setBusyEntryId(id);
    try {
      const res = await fetch(`/api/community/gratitude/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setEntryError((prev) => ({
          ...prev,
          [id]: d.error || (isId ? "Gagal menghapus catatan." : "Failed to delete entry."),
        }));
        return;
      }
      if (editingId === id) {
        setEditingId(null);
      }
      await load();
    } catch {
      setEntryError((prev) => ({
        ...prev,
        [id]: isId ? "Gagal menghapus catatan." : "Failed to delete entry.",
      }));
    } finally {
      setBusyEntryId(null);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-6" data-testid="daily-gratitude-card">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-[#1f1f1f]">
            {isId ? "Syukur Harian" : "Daily Gratitude"}
          </h2>
          {streak > 0 && (
            <span
              data-testid="gratitude-streak"
              className="rounded-md bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-semibold text-[#0b57d0]"
            >
              {isId ? `Hari ke-${streak}` : `Day ${streak}`}
            </span>
          )}
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("mine")}
            className={`inline-flex w-fit items-center rounded-lg px-3 py-1 text-xs font-semibold transition ${
              tab === "mine"
                ? "bg-[#0b57d0] text-white"
                : "border border-slate-200 bg-white text-[#444746] hover:border-[#0b57d0]"
            }`}
          >
            {isId ? "Hari Ini / Catatan Saya" : "Today / My Log"}
          </button>
          <button
            type="button"
            onClick={() => setTab("fellowship")}
            className={`inline-flex w-fit items-center rounded-lg px-3 py-1 text-xs font-semibold transition ${
              tab === "fellowship"
                ? "bg-[#0b57d0] text-white"
                : "border border-slate-200 bg-white text-[#444746] hover:border-[#0b57d0]"
            }`}
          >
            {isId ? "Persekutuan" : "Fellowship"}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="mt-3 text-xs text-[#444746]">{isId ? "Memuat..." : "Loading..."}</p>
      ) : tab === "mine" ? (
        <div className="mt-4 space-y-4">
          {!showAddForm && (
            <button
              type="button"
              onClick={openAddForm}
              data-testid="add-gratitude-entry-btn"
              className="inline-flex w-fit items-center rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0]"
            >
              {isId ? "+ Tambah Catatan Syukur" : "+ Add Gratitude Entry"}
            </button>
          )}

          {showAddForm && (
            <form onSubmit={handleSave} className="space-y-3 rounded-xl border border-slate-200 bg-[#f8f9fa] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#444746]">
                  {editingId
                    ? isId
                      ? "Edit catatan syukur"
                      : "Edit gratitude entry"
                    : isId
                      ? "Apa 3 hal yang Anda syukuri hari ini?"
                      : "What are 3 things you're grateful for today?"}
                </p>
                {todayKey && <span className="text-[11px] text-slate-400">{todayKey} WIB</span>}
              </div>

              {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

              <div className="space-y-2">
                <input
                  required
                  value={item1}
                  onChange={(e) => setItem1(e.target.value)}
                  placeholder={isId ? "1. Hal yang disyukuri hari ini *" : "1. First thing I'm grateful for *"}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
                />
                <input
                  value={item2}
                  onChange={(e) => setItem2(e.target.value)}
                  placeholder={isId ? "2. Opsional" : "2. Second thing (optional)"}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
                />
                <input
                  value={item3}
                  onChange={(e) => setItem3(e.target.value)}
                  placeholder={isId ? "3. Opsional" : "3. Third thing (optional)"}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#444746]">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                {isId
                  ? "Bagikan ke persekutuan (khusus anggota terdaftar)"
                  : "Share with fellowship (approved members only)"}
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  data-testid="save-gratitude-btn"
                  className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50"
                >
                  {saving
                    ? isId
                      ? "Menyimpan..."
                      : "Saving..."
                    : editingId
                      ? isId
                        ? "Simpan Perubahan"
                        : "Save Changes"
                      : isId
                        ? "Simpan Syukur"
                        : "Save Gratitude"}
                </button>
                {(todayEntries.length > 0 || editingId) && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={cancelForm}
                    className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#444746] hover:bg-slate-100 disabled:opacity-50"
                  >
                    {isId ? "Batal" : "Cancel"}
                  </button>
                )}
              </div>
            </form>
          )}

          {todayEntries.length > 0 && (
            <div className="space-y-2.5" data-testid="today-gratitude-list">
              {todayEntries.map((entry) => (
                <div
                  key={entry.id}
                  data-testid={`gratitude-entry-${entry.id}`}
                  className="rounded-xl border border-slate-200 bg-[#f8f9fa] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#1f1f1f]">
                        {entry.dateKey}
                        {entry.createdAt
                          ? ` • ${new Date(entry.createdAt).toLocaleTimeString("en-GB", {
                              timeZone: "Asia/Jakarta",
                              hour: "2-digit",
                              minute: "2-digit",
                            })} WIB`
                          : ""}
                      </span>
                      <button
                        type="button"
                        disabled={busyEntryId === entry.id}
                        onClick={() => toggleVisibility(entry)}
                        data-testid={`toggle-gratitude-vis-${entry.id}`}
                        className="inline-flex w-fit items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#444746] transition hover:border-[#0b57d0] hover:text-[#0b57d0] disabled:opacity-50"
                      >
                        {entry.isPublic ? (
                          <>
                            <Users className="h-3 w-3 text-[#0b57d0]" />
                            {isId ? "Dibagikan ke Persekutuan" : "Shared with Fellowship"}
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" />
                            {isId ? "Privat" : "Private"}
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        disabled={busyEntryId === entry.id}
                        onClick={() => startEdit(entry)}
                        data-testid={`edit-gratitude-${entry.id}`}
                        className="w-fit text-xs font-semibold text-[#0b57d0] hover:underline disabled:opacity-50"
                      >
                        {isId ? "Edit" : "Edit"}
                      </button>
                      <button
                        type="button"
                        disabled={busyEntryId === entry.id}
                        onClick={() => handleDelete(entry.id)}
                        data-testid={`delete-gratitude-${entry.id}`}
                        className="w-fit text-xs font-semibold text-rose-700 hover:underline disabled:opacity-50"
                      >
                        {isId ? "Hapus" : "Delete"}
                      </button>
                    </div>
                  </div>
                  <ol className="mt-2.5 list-inside list-decimal space-y-1 text-xs text-[#1f1f1f]">
                    {entry.items.map((it, idx) => (
                      <li key={idx}>{it}</li>
                    ))}
                  </ol>
                  {entryError[entry.id] && (
                    <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
                      {entryError[entry.id]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Collapsible Past Entries */}
          {history.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowPast((v) => !v)}
                className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#444746] hover:text-[#1f1f1f]"
              >
                <span>
                  {isId ? `Catatan Sebelumnya (${history.length})` : `Past Entries (${history.length})`}
                </span>
                {showPast ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showPast && (
                <div className="mt-2.5 space-y-2">
                  {history.map((h) => (
                    <div key={h.id} className="rounded-lg border border-slate-200 bg-[#f8f9fa] p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#1f1f1f]">{h.dateKey}</span>
                          <button
                            type="button"
                            disabled={busyEntryId === h.id}
                            onClick={() => toggleVisibility(h)}
                            className="inline-flex w-fit items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-[#444746] hover:border-[#0b57d0]"
                          >
                            {h.isPublic ? (
                              <>
                                <Users className="h-2.5 w-2.5 text-[#0b57d0]" />
                                {isId ? "Persekutuan" : "Shared with Fellowship"}
                              </>
                            ) : (
                              <>
                                <Lock className="h-2.5 w-2.5" />
                                {isId ? "Privat" : "Private"}
                              </>
                            )}
                          </button>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busyEntryId === h.id}
                            onClick={() => startEdit(h)}
                            className="w-fit text-[11px] font-semibold text-[#0b57d0] hover:underline disabled:opacity-50"
                          >
                            {isId ? "Edit" : "Edit"}
                          </button>
                          <button
                            type="button"
                            disabled={busyEntryId === h.id}
                            onClick={() => handleDelete(h.id)}
                            className="w-fit text-[11px] font-semibold text-rose-700 hover:underline disabled:opacity-50"
                          >
                            {isId ? "Hapus" : "Delete"}
                          </button>
                        </div>
                      </div>
                      <ol className="mt-1.5 list-inside list-decimal space-y-0.5 text-[#444746]">
                        {h.items.map((it, idx) => (
                          <li key={idx}>{it}</li>
                        ))}
                      </ol>
                      {entryError[h.id] && (
                        <p role="alert" className="mt-1.5 text-[11px] font-medium text-rose-700">
                          {entryError[h.id]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {fellowship.length === 0 ? (
            <p className="py-4 text-xs text-[#444746]">
              {isId
                ? "Belum ada catatan syukur yang dibagikan ke persekutuan."
                : "No gratitude lists have been shared with the fellowship yet."}
            </p>
          ) : (
            fellowship.map((f) => (
              <div key={f.id} className="rounded-xl border border-slate-200 bg-[#f8f9fa] p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0b57d0]">{f.displayName}</span>
                  <span className="text-[11px] text-slate-400">{f.dateKey}</span>
                </div>
                <ol className="mt-1.5 list-inside list-decimal space-y-0.5 text-[#1f1f1f]">
                  {f.items.map((it, idx) => (
                    <li key={idx}>{it}</li>
                  ))}
                </ol>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
