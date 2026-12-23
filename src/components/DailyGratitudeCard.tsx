"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Lock, Users } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

interface DailyEntry {
  id: string;
  dateKey: string;
  items: string[];
  isPublic: boolean;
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
  const [todayEntry, setTodayEntry] = useState<DailyEntry | null>(null);
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState<DailyEntry[]>([]);
  const [fellowship, setFellowship] = useState<FellowshipEntry[]>([]);

  const [editing, setEditing] = useState(false);
  const [item1, setItem1] = useState("");
  const [item2, setItem2] = useState("");
  const [item3, setItem3] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showPast, setShowPast] = useState(false);

  async function load() {
    const res = await fetch("/api/community/gratitude", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        todayKey: string;
        todayEntry: DailyEntry | null;
        streak: number;
        history: DailyEntry[];
        fellowship: FellowshipEntry[];
      };
      setTodayKey(data.todayKey);
      setTodayEntry(data.todayEntry);
      setStreak(data.streak);
      setHistory(data.history ?? []);
      setFellowship(data.fellowship ?? []);
      if (data.todayEntry) {
        setItem1(data.todayEntry.items[0] ?? "");
        setItem2(data.todayEntry.items[1] ?? "");
        setItem3(data.todayEntry.items[2] ?? "");
        setIsPublic(data.todayEntry.isPublic);
        setEditing(false);
      } else {
        setItem1("");
        setItem2("");
        setItem3("");
        setIsPublic(false);
        setEditing(true);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const items = [item1, item2, item3].map((s) => s.trim()).filter(Boolean);
    if (items.length === 0) {
      setError(isId ? "Isi minimal 1 hal yang Anda syukuri." : "Please enter at least 1 gratitude item.");
      return;
    }
    setSaving(true);
    setError("");
    const res = await fetch("/api/community/gratitude", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, isPublic }),
    });
    setSaving(false);
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      setError(d.error || "Failed to save.");
      return;
    }
    await load();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/community/gratitude/${id}`, { method: "DELETE" });
    if (res.ok) {
      await load();
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-[#1f1f1f]">
            {isId ? "Syukur Harian" : "Daily Gratitude"}
          </h2>
          {streak > 0 && (
            <span className="rounded-md bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-semibold text-[#0b57d0]">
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
          {!editing && todayEntry ? (
            <div className="rounded-xl border border-slate-200 bg-[#f8f9fa] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1f1f1f]">
                  {todayEntry.dateKey} ·{" "}
                  <span className="inline-flex items-center gap-1 font-medium text-[#444746]">
                    {todayEntry.isPublic ? (
                      <>
                        <Users className="h-3 w-3 text-[#0b57d0]" />
                        {isId ? "Dibagikan ke Persekutuan" : "Shared with Fellowship"}
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        {isId ? "Privat untuk saya" : "Private to me"}
                      </>
                    )}
                  </span>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="text-xs font-semibold text-[#0b57d0] hover:underline"
                  >
                    {isId ? "Edit" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(todayEntry.id)}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    {isId ? "Hapus" : "Delete"}
                  </button>
                </div>
              </div>
              <ol className="mt-2.5 list-inside list-decimal space-y-1 text-xs text-[#1f1f1f]">
                {todayEntry.items.map((it, idx) => (
                  <li key={idx}>{it}</li>
                ))}
              </ol>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-3 rounded-xl border border-slate-200 bg-[#f8f9fa] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#444746]">
                  {isId ? "Apa 3 hal yang Anda syukuri hari ini?" : "What are 3 things you're grateful for today?"}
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
                  className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50"
                >
                  {saving ? (isId ? "Menyimpan..." : "Saving...") : isId ? "Simpan Syukur" : "Save Gratitude"}
                </button>
                {todayEntry && (
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#444746]"
                  >
                    {isId ? "Batal" : "Cancel"}
                  </button>
                )}
              </div>
            </form>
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
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1f1f1f]">{h.dateKey}</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(h.id)}
                          className="text-[11px] text-rose-700 hover:underline"
                        >
                          {isId ? "Hapus" : "Delete"}
                        </button>
                      </div>
                      <ol className="mt-1.5 list-inside list-decimal space-y-0.5 text-[#444746]">
                        {h.items.map((it, idx) => (
                          <li key={idx}>{it}</li>
                        ))}
                      </ol>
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
