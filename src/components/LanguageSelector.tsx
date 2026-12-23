"use client";

import { useEffect, useState } from "react";
import { parseLanguagesList } from "./CountryFlag";

interface SpokenLanguageRow {
  id: string;
  slug: string;
  name: string;
}

export function LanguageSelector({
  value,
  onChange,
  placeholder = "Add new language (e.g. Swahili, Thai)",
  addLabel = "Add",
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  addLabel?: string;
}) {
  const [options, setOptions] = useState<SpokenLanguageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function loadLanguages() {
    setLoading(true);
    setFetchError("");
    try {
      const r = await fetch("/api/languages", { cache: "no-store" });
      if (!r.ok) {
        setFetchError("Could not load languages.");
        return;
      }
      const d = (await r.json()) as { languages?: SpokenLanguageRow[] };
      setOptions(d.languages ?? []);
    } catch {
      setFetchError("Could not load languages.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLanguages();
  }, []);

  const selected = parseLanguagesList(value);

  function toggle(langName: string) {
    const active = selected.some((x) => x.toLowerCase() === langName.toLowerCase());
    const next = active
      ? selected.filter((x) => x.toLowerCase() !== langName.toLowerCase())
      : [...selected, langName];
    onChange(next.join(", "));
  }

  async function addNewLanguage() {
    const name = customInput.trim();
    if (!name) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/languages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = (await res.json()) as { language?: SpokenLanguageRow; existed?: boolean; error?: string };
      if (!res.ok || !data.language) {
        setErr(data.error || "Could not add language.");
        return;
      }
      const added = data.language;
      setOptions((prev) =>
        prev.some((x) => x.slug === added.slug)
          ? prev
          : [...prev, added].sort((a, b) => a.name.localeCompare(b.name))
      );
      if (!selected.some((x) => x.toLowerCase() === added.name.toLowerCase())) {
        onChange([...selected, added.name].join(", "));
      } else if (data.existed) {
        setErr(`"${added.name}" is already selected.`);
      }
      setCustomInput("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
        <span className="font-semibold text-[#444746]">Selected:</span>
        {selected.length === 0 ? (
          <span className="text-slate-400">None selected</span>
        ) : (
          selected.map((langName) => (
            <button
              key={langName}
              type="button"
              onClick={() => toggle(langName)}
              className="inline-flex items-center gap-1 rounded-full bg-[#0b57d0] px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-[#0842a0]"
            >
              <span>{langName}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))
        )}
      </div>

      <div className="flex flex-wrap gap-1.5" data-testid="language-chips">
        {loading && (
          <span className="text-xs text-slate-400">Loading languages...</span>
        )}
        {!loading && fetchError && (
          <div className="flex items-center gap-2 text-xs text-red-600">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={() => void loadLanguages()}
              className="font-semibold text-[#0b57d0] hover:underline"
            >
              Retry
            </button>
          </div>
        )}
        {!loading && !fetchError && options.map((opt) => {
          const active = selected.some((x) => x.toLowerCase() === opt.name.toLowerCase());
          return (
            <button
              key={opt.slug}
              type="button"
              onClick={() => toggle(opt.name)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "bg-[#e8f0fe] text-[#0b57d0] ring-1 ring-[#0b57d0]/40"
                  : "bg-[#f0f4f9] text-[#444746] hover:bg-slate-200"
              }`}
            >
              {active && (
                <svg className="h-3 w-3 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M16.704 5.29a1 1 0 010 1.414l-7.2 7.2a1 1 0 01-1.414 0l-3.2-3.2a1 1 0 111.414-1.414L8.8 11.786l6.49-6.496a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
              <span>{opt.name}</span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-1.5">
        <input
          type="text"
          aria-label="Add new language"
          value={customInput}
          onChange={(e) => {
            setCustomInput(e.target.value);
            if (err) setErr("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void addNewLanguage();
            }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
        />
        <button
          type="button"
          disabled={busy || !customInput.trim()}
          onClick={() => void addNewLanguage()}
          data-testid="add-language-btn"
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            customInput.trim()
              ? "bg-[#0b57d0] text-white hover:bg-[#0842a0]"
              : "bg-slate-200 text-slate-500"
          } disabled:cursor-not-allowed`}
        >
          {busy ? "..." : addLabel}
        </button>
      </div>
      {err && <p className="text-xs text-red-700">{err}</p>}
    </div>
  );
}
