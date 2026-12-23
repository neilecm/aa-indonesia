import { DAYS_EN, DAYS_ID, formatTime12h, formatTimezoneLabel } from "./i18n";
import { normalizeZoomJoinUrl } from "./zoom";

export interface WhatsAppMeetingInput {
  title: string;
  titleId: string;
  city: string;
  dayOfWeek: number;
  time24: string;
  timezone: string;
  format: string;
  accessType: string;
  venueName?: string | null;
  address?: string | null;
  entryNotes?: string | null;
  lat?: number | null;
  lng?: number | null;
  zoomUrl?: string | null;
  zoomMeetingId?: string | null;
  zoomPasscode?: string | null;
  isPaused?: boolean;
  pauseReason?: string | null;
}

function stripProblematicGlyphs(input: string): string {
  return input.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\uFFFD]/gu, "").trim();
}

export function formatMeetingWhatsAppText(m: WhatsAppMeetingInput): string {
  const dayEn = DAYS_EN[m.dayOfWeek] ?? "";
  const dayId = DAYS_ID[m.dayOfWeek] ?? "";
  const tzLabel = formatTimezoneLabel(m.timezone);
  const time12 = formatTime12h(m.time24);

  const lines: string[] = [
    `*A.A. Indonesia - Meeting Update / Info Pertemuan*`,
    ``,
    `*${stripProblematicGlyphs(m.title)}* (${stripProblematicGlyphs(m.titleId)})`,
    `Schedule: ${dayEn} / ${dayId} at ${m.time24} (${time12}) ${tzLabel}`,
    `City: ${m.city.toUpperCase()} | ${m.format.replace(/_/g, " ")} | ${m.accessType}`,
  ];

  if (m.isPaused) {
    lines.push(
      `[PAUSED] *TEMPORARILY PAUSED / SEMENTARA DITUNDA*${
        m.pauseReason ? `: ${stripProblematicGlyphs(m.pauseReason)}` : ""
      }`
    );
  }

  if (m.venueName || m.address) {
    lines.push(
      `Venue: ${[m.venueName, m.address].filter(Boolean).map((s) => stripProblematicGlyphs(s!)).join(", ")}`
    );
  }
  if (m.entryNotes) {
    lines.push(`Notes: ${stripProblematicGlyphs(m.entryNotes)}`);
  }
  if (m.lat != null && m.lng != null) {
    lines.push(`Google Maps: https://maps.google.com/?q=${m.lat},${m.lng}`);
  }
  const normalizedZoom = normalizeZoomJoinUrl(m.zoomUrl, m.zoomMeetingId);
  if (normalizedZoom) {
    lines.push(`Zoom: ${normalizedZoom}`);
    if (m.zoomMeetingId) lines.push(`  ID: ${m.zoomMeetingId}`);
    if (m.zoomPasscode) lines.push(`  Passcode: ${m.zoomPasscode}`);
  }

  lines.push(``, `More info / Info lengkap: https://aa-indonesia.org`);
  return lines.join("\n");
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/**
 * Normalizes a phone number into international digits (defaults leading 0 to Indonesia +62).
 */
export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppDirectUrl(phone: string, prefillText?: string): string {
  const digits = normalizePhoneForWhatsApp(phone);
  const base = `https://wa.me/${digits}`;
  return prefillText ? `${base}?text=${encodeURIComponent(prefillText)}` : base;
}
