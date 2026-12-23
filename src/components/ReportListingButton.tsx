"use client";

import { useState } from "react";

export function ReportListingButton({
  targetType,
  targetId,
  locale = "en",
}: {
  targetType: "MEETING" | "CONTACT";
  targetId: string;
  locale?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/listings/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, reason: reason.trim() }),
      });
      const data = (await res.json()) as { error?: string; autoHidden?: boolean };
      if (!res.ok) {
        setStatus(data.error || "Could not submit report.");
      } else {
        setStatus(
          locale === "id"
            ? "Laporan terkirim. Terima kasih."
            : data.autoHidden
            ? "Report sent. Listing hidden for steward review."
            : "Report sent. Thank you."
        );
        setReason("");
        setOpen(false);
      }
    } finally {
      setBusy(false);
    }
  }

  if (status) {
    return (
      <span className="text-xs font-medium text-[#0b57d0]" data-testid="report-status">
        {status}
      </span>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid={`report-${targetType.toLowerCase()}-${targetId}`}
        className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-[#444746] hover:bg-slate-100"
      >
        {locale === "id" ? "Laporkan info salah" : "Report issue"}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-wrap items-center gap-2">
      <input
        type="text"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={locale === "id" ? "Alasan (mis. jadwal tutup)" : "Reason (e.g. closed or wrong link)"}
        className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
        required
        minLength={3}
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-[#1f1f1f] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {busy ? "..." : locale === "id" ? "Kirim" : "Send"}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded-full px-2.5 py-1.5 text-xs text-[#444746] hover:bg-slate-100"
      >
        {locale === "id" ? "Batal" : "Cancel"}
      </button>
    </form>
  );
}
