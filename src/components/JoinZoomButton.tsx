"use client";

import { useEffect, useState } from "react";
import {
  buildZoomAppDeepLink,
  buildZoomWebClientUrl,
  extractZoomMeetingDigits,
  normalizeZoomJoinUrl,
} from "@/lib/zoom";
import { buildWhatsAppDirectUrl } from "@/lib/whatsapp";
import { Check, Copy, ExternalLink, Video, WhatsAppIcon, X } from "./Icons";

export interface FallbackZoomInfo {
  title: string;
  timeLabel?: string;
  zoomUrl: string;
  zoomMeetingId?: string | null;
  zoomPasscode?: string | null;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback for restricted Safari/HTTP contexts
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function JoinZoomButton({
  meetingTitle,
  format,
  zoomUrl,
  zoomMeetingId,
  zoomPasscode,
  entryNotes,
  contactPhones = [],
  fallbackZoom,
  isPaused = false,
  locale = "en",
  label,
  compact = false,
}: {
  meetingTitle: string;
  format: string;
  zoomUrl?: string | null;
  zoomMeetingId?: string | null;
  zoomPasscode?: string | null;
  entryNotes?: string | null;
  contactPhones?: string[];
  fallbackZoom?: FallbackZoomInfo | null;
  isPaused?: boolean;
  locale?: "en" | "id";
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (isPaused) return null;

  const normalizedUrl = normalizeZoomJoinUrl(zoomUrl, zoomMeetingId);
  const isZoomCapable = format === "ZOOM" || format === "HYBRID" || Boolean(normalizedUrl);
  if (!isZoomCapable) return null;

  const digits = extractZoomMeetingDigits(zoomMeetingId, normalizedUrl ?? zoomUrl);
  const webClientUrl = buildZoomWebClientUrl(normalizedUrl ?? zoomUrl, zoomMeetingId, zoomPasscode);
  const appDeepLink = buildZoomAppDeepLink(normalizedUrl ?? zoomUrl, zoomMeetingId, zoomPasscode);

  async function handleCopy(field: string, value: string) {
    const ok = await copyTextSafely(value);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => setCopiedField((cur) => (cur === field ? null : cur)), 2000);
    }
  }

  const primaryLabel =
    label ??
    (normalizedUrl
      ? locale === "id"
        ? "Gabung Zoom"
        : "Join Zoom Meeting"
      : locale === "id"
        ? "Info Link Zoom"
        : "Get Zoom Link");

  const padClass = compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-xs min-h-[38px]";

  return (
    <>
      <div className="inline-flex flex-wrap items-center gap-1.5">
        {normalizedUrl ? (
          <>
            <a
              href={normalizedUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="join-zoom-link"
              className={`inline-flex items-center gap-1.5 rounded-full bg-[#0b57d0] font-semibold text-white transition hover:bg-[#0842a0] active:scale-[0.99] ${padClass}`}
            >
              <Video strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
              <span>{primaryLabel}</span>
            </a>
            <button
              type="button"
              onClick={() => setOpen(true)}
              data-testid="join-zoom-options"
              aria-label={
                locale === "id" ? "Opsi Zoom, browser & passcode" : "Zoom browser join & passcode options"
              }
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#0b57d0]/25 bg-[#e8f0fe] font-semibold text-[#0b57d0] transition hover:bg-[#d3e3fd] ${
                compact ? "px-2.5 py-1.5 text-[11px]" : "px-3 py-2 text-xs min-h-[38px]"
              }`}
            >
              <span>{locale === "id" ? "Browser / ID" : "Browser / ID"}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            data-testid="get-zoom-link"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0b57d0] font-semibold text-white transition hover:bg-[#0842a0] ${padClass}`}
          >
            <Video strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
            <span>{primaryLabel}</span>
          </button>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={meetingTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-md sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-[11px] font-semibold text-[#0b57d0]">
                  <Video strokeWidth={1.75} className="h-3 w-3" />
                  <span>Zoom Meeting</span>
                </span>
                <h3 className="mt-2 break-words text-base font-semibold text-[#1f1f1f]">
                  {meetingTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Zoom options"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f0f4f9] text-[#444746] hover:bg-slate-200"
              >
                <X strokeWidth={1.75} className="h-4 w-4" />
              </button>
            </div>

            {normalizedUrl ? (
              <div className="mt-4 space-y-3">
                <a
                  href={normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0b57d0] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0842a0]"
                >
                  <Video strokeWidth={1.75} className="h-4 w-4" />
                  <span>
                    {locale === "id" ? "Buka Tautan Zoom Utama" : "Launch Zoom Meeting"}
                  </span>
                  <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5" />
                </a>

                {webClientUrl && (
                  <a
                    href={webClientUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-[#f0f4f9] px-4 py-2.5 text-xs font-semibold text-[#1f1f1f] transition hover:bg-slate-200"
                  >
                    <span>
                      {locale === "id"
                        ? "Gabung via Browser (Tanpa Aplikasi Zoom)"
                        : "Join in Web Browser (No App Needed)"}
                    </span>
                    <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5" />
                  </a>
                )}

                {appDeepLink && (
                  <a
                    href={appDeepLink}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#444746] transition hover:bg-[#f0f4f9]"
                  >
                    <span>
                      {locale === "id"
                        ? "Buka Langsung di Aplikasi Zoom"
                        : "Open Directly in Zoom App"}
                    </span>
                  </a>
                )}

                {(zoomMeetingId || digits || zoomPasscode) && (
                  <div className="space-y-2 rounded-2xl bg-[#f0f4f9] p-3.5 text-xs">
                    {(zoomMeetingId || digits) && (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[#444746]">Meeting ID: </span>
                          <strong className="break-all text-[#1f1f1f]">
                            {zoomMeetingId || digits}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy("id", (digits || zoomMeetingId || "").trim())}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0b57d0] hover:bg-[#e8f0fe]"
                        >
                          {copiedField === "id" ? (
                            <>
                              <Check strokeWidth={1.75} className="h-3 w-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy strokeWidth={1.75} className="h-3 w-3" />
                              <span>Copy ID</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {zoomPasscode && (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[#444746]">Passcode: </span>
                          <strong className="break-all text-[#1f1f1f]">{zoomPasscode}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy("pass", zoomPasscode)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0b57d0] hover:bg-[#e8f0fe]"
                        >
                          {copiedField === "pass" ? (
                            <>
                              <Check strokeWidth={1.75} className="h-3 w-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy strokeWidth={1.75} className="h-3 w-3" />
                              <span>Copy Pass</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2">
                      <span className="truncate text-[11px] text-[#444746]">{normalizedUrl}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy("url", normalizedUrl)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#444746] hover:bg-slate-100"
                      >
                        {copiedField === "url" ? "Copied!" : "Copy Link"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs text-[#444746]">
                <div className="rounded-2xl bg-[#f0f4f9] p-3.5 leading-relaxed">
                  {entryNotes ||
                    (locale === "id"
                      ? "Tautan Zoom grup ini dibagikan oleh kontak lokal untuk menjaga keamanan dan anonimitas pertemuan."
                      : "This group shares its current Zoom link via local trusted servant contact to keep the room safe.")}
                </div>

                {contactPhones.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-semibold text-[#1f1f1f]">
                      {locale === "id"
                        ? "Minta Link Zoom via WhatsApp:"
                        : "Request Today's Zoom Link on WhatsApp:"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {contactPhones.map((ph) => (
                        <a
                          key={ph}
                          href={buildWhatsAppDirectUrl(
                            ph,
                            `Hi, may I please have the Zoom link for ${meetingTitle}?`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <WhatsAppIcon className="h-4 w-4 text-emerald-600" />
                          <span>{ph.trim()}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {fallbackZoom && (
                  <div className="rounded-2xl border border-blue-200/80 bg-[#e8f0fe]/50 p-3.5">
                    <p className="text-[11px] font-semibold text-[#0b57d0]">
                      {locale === "id"
                        ? "Atau langsung gabung pertemuan Zoom terbuka berikutnya:"
                        : "Or join the next open Indonesia Zoom meeting right now:"}
                    </p>
                    <p className="mt-1 font-semibold text-[#1f1f1f]">{fallbackZoom.title}</p>
                    {fallbackZoom.timeLabel && (
                      <p className="text-[11px] text-[#444746]">{fallbackZoom.timeLabel}</p>
                    )}
                    <a
                      href={fallbackZoom.zoomUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
                    >
                      <Video strokeWidth={1.75} className="h-3.5 w-3.5" />
                      <span>
                        {locale === "id" ? "Gabung Zoom Terbuka" : "Join Open Zoom Meeting"}
                      </span>
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
