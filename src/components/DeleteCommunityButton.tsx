"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "./Icons";

export function DeleteCommunityButton({
  communityId,
  communityName,
}: {
  communityId: string;
  communityName: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!window.confirm(`Delete community "${communityName}" permanently?`)) return;
    setBusy(true);
    const res = await fetch(`/api/community/groups/${communityId}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      router.push("/community/groups");
      router.refresh();
    } else {
      alert("Unable to delete this community.");
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={onDelete}
      className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
    >
      <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" />
      <span>{busy ? "Deleting..." : "Delete Community"}</span>
    </button>
  );
}
