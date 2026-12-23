"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Users } from "./Icons";

interface MemberOption {
  id: string;
  displayName: string;
}

export function MemberTagPicker({
  selectedIds,
  onChange,
  compact = false,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  compact?: boolean;
}) {
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/community/members")
      .then((r) => (r.ok ? r.json() : { members: [] }))
      .then((d: { members?: MemberOption[] }) => {
        if (active) setMembers(d.members ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function toggle(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  if (members.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#f0f4f9] font-medium text-[#3b6ea5] transition hover:bg-[#e8f0fe] ${
            compact ? "px-3 py-1 text-[11px]" : "px-3.5 py-1.5 text-xs"
          }`}
        >
          <Users strokeWidth={1.75} className="h-3.5 w-3.5" />
          <span>
            {selectedIds.length > 0
              ? `Tagged Members (${selectedIds.length})`
              : "Tag Members in Media (Requires Their Approval)"}
          </span>
        </button>

        {selectedIds.length > 0 && (
          <span className="inline-flex items-center gap-1 text-[11px] text-amber-800">
            <ShieldCheck strokeWidth={1.75} className="h-3.5 w-3.5" />
            <span>Hidden from others until every tagged member approves</span>
          </span>
        )}
      </div>

      {open && (
        <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2.5">
          {members.map((m) => {
            const active = selectedIds.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggle(m.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-[#3b6ea5] text-white"
                    : "bg-[#f0f4f9] text-[#444746] hover:bg-[#e8f0fe]"
                }`}
              >
                {active ? `✓ ${m.displayName}` : m.displayName}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
