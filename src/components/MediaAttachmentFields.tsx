"use client";

import { useRef, useState } from "react";
import { Upload } from "./Icons";
import {
  compressAndUploadMedia,
  formatBytes,
} from "@/lib/client-media-compress";
import { useLanguage } from "./LanguageProvider";

export interface UploadedMediaResult {
  kind: "image" | "video";
  url: string;
}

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
  uploadedMedia?: UploadedMediaResult | null;
  onUploadedChange?: (media: UploadedMediaResult | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

function isValidMediaUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (
    trimmed.startsWith("/api/media/") ||
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("/venues/")
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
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
  uploadLabel,
  urlPlaceholder,
  testIdPrefix,
  stacked = false,
  uploadedMedia = null,
  onUploadedChange,
  onUploadingChange,
}: MediaAttachmentFieldsProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [internalUploading, setInternalUploading] = useState(false);
  const [internalStage, setInternalStage] = useState("");
  const [internalError, setInternalError] = useState("");
  const [urlError, setUrlError] = useState("");

  const resolvedUploadLabel = uploadLabel ?? t.media.uploadLabel;
  const resolvedUrlPlaceholder = urlPlaceholder ?? t.media.urlPlaceholder;

  const isUploading = internalUploading;
  const hasFileOrUpload = Boolean(file || uploadedMedia);
  const activeError =
    errorText || internalError || (!hasFileOrUpload && !isUploading ? urlError : "");
  const activeStatus = activeError
    ? ""
    : isUploading
      ? internalStage || t.media.uploadingFile
      : statusText || "";

  async function handleFileSelect(selected: File | null) {
    setInternalError("");
    setUrlError("");
    onFileChange(selected);

    if (!selected) {
      onUploadedChange?.(null);
      setInternalStage("");
      return;
    }

    if (!onUploadedChange) {
      return;
    }

    onUploadedChange(null);
    setInternalUploading(true);
    onUploadingChange?.(true);
    setInternalStage(t.media.uploadingFile);

    try {
      const uploaded = await compressAndUploadMedia(selected, {
        onStage: (stage) => setInternalStage(stage),
      });
      onUploadedChange({ kind: uploaded.kind, url: uploaded.url });
      setInternalStage("");
    } catch (err) {
      setInternalStage("");
      onFileChange(null);
      onUploadedChange(null);
      if (inputRef.current) inputRef.current.value = "";
      setInternalError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setInternalUploading(false);
      onUploadingChange?.(false);
    }
  }

  function handleClear() {
    if (isUploading) return;
    onFileChange(null);
    onUploadedChange?.(null);
    setInternalStage("");
    setInternalError("");
    if (inputRef.current) inputRef.current.value = "";
  }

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
          className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-[#f0f4f9] text-xs font-medium text-[#0b57d0] transition ${
            isUploading
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer hover:bg-[#e8f0fe]"
          } ${compact ? "px-3 py-2 sm:py-1.5" : "px-3.5 py-2"}`}
        >
          {isUploading ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-3.5 w-3.5 shrink-0 animate-spin text-[#0b57d0]"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeOpacity="0.25"
              />
              <path
                d="M21 12a9 9 0 0 0-9-9"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <Upload strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="whitespace-nowrap">
            {file
              ? `${file.name} (${formatBytes(file.size)})`
              : resolvedUploadLabel}
          </span>
          <input
            ref={inputRef}
            type="file"
            disabled={isUploading}
            data-testid={testIdPrefix ? `${testIdPrefix}-file` : undefined}
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
            onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </label>

        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <input
            value={url}
            onChange={(e) => {
              const next = e.target.value;
              onUrlChange(next);
              if (urlError && isValidMediaUrlInput(next)) {
                setUrlError("");
              }
            }}
            onBlur={() => {
              if (!hasFileOrUpload && !isUploading && !isValidMediaUrlInput(url)) {
                setUrlError(t.media.invalidUrl);
              } else {
                setUrlError("");
              }
            }}
            data-testid={testIdPrefix ? `${testIdPrefix}-url` : undefined}
            placeholder={resolvedUrlPlaceholder}
            className={`min-w-0 w-full rounded-xl border border-slate-200 bg-white text-xs ${
              compact ? "px-3 py-2 sm:py-1.5" : "px-3 py-2"
            }`}
          />
          {(file || uploadedMedia) && !isUploading && (
            <button
              type="button"
              onClick={handleClear}
              className="shrink-0 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100"
            >
              {t.media.clear}
            </button>
          )}
        </div>
      </div>

      {isUploading && (
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#0b57d0]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-3.5 w-3.5 shrink-0 animate-spin"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeOpacity="0.25"
            />
            <path
              d="M21 12a9 9 0 0 0-9-9"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          <span>{activeStatus}</span>
        </div>
      )}

      {!isUploading && activeStatus && (
        <p className="text-[11px] font-medium text-[#0b57d0]">{activeStatus}</p>
      )}

      {!isUploading && !activeError && uploadedMedia && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
          {uploadedMedia.kind === "image" ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={uploadedMedia.url}
              alt={file?.name || t.media.uploaded}
              className="h-10 w-10 rounded-lg border border-emerald-200 object-cover"
            />
          ) : (
            <video
              src={uploadedMedia.url}
              controls
              playsInline
              preload="metadata"
              className="h-12 w-20 rounded-lg bg-black"
            />
          )}
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0l-3.25-3.27a1 1 0 1 1 1.42-1.41l2.54 2.556 6.54-6.584a1 1 0 0 1 1.414-.006Z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{t.media.uploaded}</span>
            </span>
            {file?.name && (
              <p className="truncate text-[11px] text-emerald-700">{file.name}</p>
            )}
          </div>
        </div>
      )}

      {activeError && (
        <p className="text-xs font-medium text-red-700">{activeError}</p>
      )}
    </div>
  );
}
