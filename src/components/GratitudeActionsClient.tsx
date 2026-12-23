"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function GratitudeActionsClient({
  noteId,
}: {
  noteId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function decide(approved: boolean) {
    setBusy(true);
    await fetch(`/api/community/gratitude/${noteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(approved ? { approved: true } : { hidden: true }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="mt-2 flex gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => decide(true)}
        className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
      >
        Approve & Show
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => decide(false)}
        className="rounded bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
      >
        Dismiss
      </button>
    </div>
  );
}
