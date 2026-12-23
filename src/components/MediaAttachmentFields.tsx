"use client";

import { useRef } from "react";
import { Upload } from "./Icons";
import { formatBytes } from "@/lib/client-media-compress";

interface MediaAttachmentFieldsProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  url: string;
  onUrlChange: (url: string) => void;
  statusText?: string;
  errorText?: string;
  compact?: boolean;
  uploadLabel?: string;
  urlPlaceholder?: string;
  testIdPrefix?: string;
  stacked?: boolean;
}

/**
 * Shared Orkut/Gemini-minimalist media input pairing browser pre-compressed file
 * upload with optional YouTube/Vimeo/image/video URL entry.
 */
export function MediaAttachmentFields({
  file,
  onFileChange,
  url,
  onUrlChange,
  statusText,
  errorText,
  compact = false,
  uploadLabel = "Upload Image or Video",
  urlPlaceholder = "Or paste Image / Video / YouTube URL",
  testIdPrefix,
  stacked = false,
}: MediaAttachmentFieldsProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <div
        className={
          stacked
            ? "flex flex-col gap-2"
            : "flex flex-col gap-2 sm:flex-row sm:items-center"
        }
      >
        <label
          className={`inline-flex w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-[#f0f4f9] text-xs font-medium text-[#0b57d0] transition hover:bg-[#e8f0fe] ${
            compact ? "px-3 py-2 sm:py-1.5" : "px-3.5 py-2"
          }`}
        >
          <Upload strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">
            {file ? `${file.name} (${formatBytes(file.size)})` : uploadLabel}
          </span>
          <input
            ref={inputRef}
            type="file"
            data-testid={testIdPrefix ? `${testIdPrefix}-file` : undefined}
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
            onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </label>

        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <input
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            data-testid={testIdPrefix ? `${testIdPrefix}-url` : undefined}
            placeholder={urlPlaceholder}
            className={`min-w-0 w-full rounded-xl border border-slate-200 bg-white text-xs ${
              compact ? "px-3 py-2 sm:py-1.5" : "px-3 py-2"
            }`}
          />
          {file && (
            <button
              type="button"
              onClick={() => {
                onFileChange(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              className="shrink-0 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {statusText && <p className="text-[11px] font-medium text-[#3b6ea5]">{statusText}</p>}
      {errorText && <p className="text-xs font-medium text-red-700">{errorText}</p>}
    </div>
  );
}
