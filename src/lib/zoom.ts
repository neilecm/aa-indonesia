/**
 * Zoom link normalization, browser-client & native app helpers, plus optional
 * Server-to-Server OAuth helper (works gracefully even without ZOOM_* env vars).
 */

export function extractZoomMeetingDigits(
  zoomMeetingId?: string | null,
  zoomUrl?: string | null
): string | null {
  if (zoomMeetingId) {
    const cleaned = zoomMeetingId.replace(/\D/g, "");
    if (cleaned.length >= 9 && cleaned.length <= 13) return cleaned;
  }
  if (zoomUrl) {
    const match = zoomUrl.match(/\/j\/(\d{9,13})/i) ?? zoomUrl.match(/[?&]confno=(\d{9,13})/i);
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * Normalizes a Zoom join URL or builds one from a Meeting ID.
 * Rejects non-HTTP(S) schemes (e.g. javascript:) and auto-prepends https:// for bare domains.
 */
export function normalizeZoomJoinUrl(
  zoomUrl?: string | null,
  zoomMeetingId?: string | null
): string | null {
  const raw = zoomUrl?.trim();
  if (raw) {
    const candidate = /^https?:\/\//i.test(raw)
      ? raw
      : /^[a-z0-9.-]*zoom\.us\//i.test(raw)
        ? `https://${raw}`
        : "";
    if (candidate) {
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
          return parsed.toString();
        }
      } catch {
        // Fall through to Meeting ID check
      }
    }
  }

  const digits = extractZoomMeetingDigits(zoomMeetingId, zoomUrl);
  if (digits) {
    return `https://us02web.zoom.us/j/${digits}`;
  }
  return null;
}

/**
 * Builds Zoom's browser-based Web Client join URL (no desktop/mobile app required).
 */
export function buildZoomWebClientUrl(
  zoomUrl?: string | null,
  zoomMeetingId?: string | null,
  zoomPasscode?: string | null
): string | null {
  const digits = extractZoomMeetingDigits(zoomMeetingId, zoomUrl);
  if (!digits) return null;
  const pwd = zoomPasscode?.trim();
  return `https://app.zoom.us/wc/join/${digits}${pwd ? `?pwd=${encodeURIComponent(pwd)}` : ""}`;
}

/**
 * Builds a native Zoom app deep link (`zoommtg://`) for direct desktop/mobile launch.
 */
export function buildZoomAppDeepLink(
  zoomUrl?: string | null,
  zoomMeetingId?: string | null,
  zoomPasscode?: string | null
): string | null {
  const digits = extractZoomMeetingDigits(zoomMeetingId, zoomUrl);
  if (!digits) return null;
  const pwd = zoomPasscode?.trim();
  return `zoommtg://zoom.us/join?confno=${digits}${pwd ? `&pwd=${encodeURIComponent(pwd)}` : ""}`;
}

export function extractPhonesFromText(text?: string | null): string[] {
  if (!text) return [];
  return text.match(/\+?\d[\d\s-]{8,}\d/g) ?? [];
}
