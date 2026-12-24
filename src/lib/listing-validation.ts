import { getCommunityDict, type AppLocale } from "./community-i18n";
import { slugifyRegion } from "./regions";
import { extractZoomMeetingDigits } from "./zoom";

export const VALID_MEETING_FORMATS = ["ZOOM", "IN_PERSON", "HYBRID"] as const;
export const VALID_ACCESS_TYPES = ["OPEN", "CLOSED"] as const;
export const VALID_CONTACT_AUDIENCES = ["GENERAL", "MEN", "WOMEN"] as const;

export type MeetingFormatValue = (typeof VALID_MEETING_FORMATS)[number];
export type AccessTypeValue = (typeof VALID_ACCESS_TYPES)[number];

export type MeetingFieldKey =
  | "title"
  | "city"
  | "format"
  | "accessType"
  | "dayOfWeek"
  | "time24"
  | "venueName"
  | "address"
  | "location"
  | "zoomUrl"
  | "zoomMeetingId"
  | "mediaUrl";

export type ContactFieldKey = "firstName" | "region" | "phone" | "email" | "location";

export type RegionFieldKey = "newRegion";

export interface ValidationIssue<F extends string = string> {
  field: F;
  error: string;
}

const TIME_24_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_RE = /^[+]?[\d\s().-]+$/;

export function isValidZoomUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z0-9.-]*zoom\.us\//i.test(trimmed)
      ? `https://${trimmed}`
      : "";
  if (!candidate) return false;
  try {
    const parsed = new URL(candidate);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

export function isValidMediaInput(raw: string): boolean {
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
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

function parseCoordinate(raw: unknown): { empty: boolean; value: number | null; valid: boolean } {
  if (raw === undefined || raw === null) {
    return { empty: true, value: null, valid: true };
  }
  if (typeof raw === "string" && raw.trim() === "") {
    return { empty: true, value: null, valid: true };
  }
  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num)) {
    return { empty: false, value: null, valid: false };
  }
  return { empty: false, value: num, valid: true };
}

export function validateCoordinates(
  rawLat: unknown,
  rawLng: unknown
): { lat: number | null; lng: number | null; valid: boolean } {
  const lat = parseCoordinate(rawLat);
  const lng = parseCoordinate(rawLng);
  if (lat.empty && lng.empty) {
    return { lat: null, lng: null, valid: true };
  }
  if (lat.empty !== lng.empty || !lat.valid || !lng.valid) {
    return { lat: null, lng: null, valid: false };
  }
  if (
    lat.value === null ||
    lng.value === null ||
    lat.value < -90 ||
    lat.value > 90 ||
    lng.value < -180 ||
    lng.value > 180
  ) {
    return { lat: null, lng: null, valid: false };
  }
  return { lat: lat.value, lng: lng.value, valid: true };
}

export interface MeetingValidationInput {
  title?: unknown;
  city?: unknown;
  dayOfWeek?: unknown;
  time24?: unknown;
  format?: unknown;
  accessType?: unknown;
  venueName?: unknown;
  address?: unknown;
  lat?: unknown;
  lng?: unknown;
  zoomUrl?: unknown;
  zoomMeetingId?: unknown;
  mediaUrl?: unknown;
}

export function validateMeetingInput(
  input: MeetingValidationInput,
  locale: AppLocale = "en"
): ValidationIssue<MeetingFieldKey> | null {
  const msg = getCommunityDict(locale).myListings;

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) {
    return { field: "title", error: msg.meetingTitleRequired };
  }
  if (title.length > 120) {
    return { field: "title", error: msg.meetingTitleTooLong };
  }

  const city = typeof input.city === "string" ? input.city.trim() : "";
  if (!city) {
    return { field: "city", error: msg.meetingCityRequired };
  }

  const format = typeof input.format === "string" ? input.format.trim() : "";
  if (!VALID_MEETING_FORMATS.includes(format as MeetingFormatValue)) {
    return { field: "format", error: msg.meetingFormatInvalid };
  }

  const accessType =
    input.accessType === undefined || input.accessType === null || input.accessType === ""
      ? "OPEN"
      : String(input.accessType).trim();
  if (!VALID_ACCESS_TYPES.includes(accessType as AccessTypeValue)) {
    return { field: "accessType", error: msg.meetingAccessInvalid };
  }

  const day =
    input.dayOfWeek === undefined || input.dayOfWeek === null || input.dayOfWeek === ""
      ? NaN
      : Number(input.dayOfWeek);
  if (!Number.isInteger(day) || day < 0 || day > 6) {
    return { field: "dayOfWeek", error: msg.meetingDayInvalid };
  }

  const time24 = typeof input.time24 === "string" ? input.time24.trim() : "";
  if (!TIME_24_RE.test(time24)) {
    return { field: "time24", error: msg.meetingTimeInvalid };
  }

  const coords = validateCoordinates(input.lat, input.lng);
  if (!coords.valid) {
    return { field: "location", error: msg.coordinatesInvalid };
  }

  const venueName = typeof input.venueName === "string" ? input.venueName.trim() : "";
  const address = typeof input.address === "string" ? input.address.trim() : "";
  const hasMapPin = coords.lat !== null && coords.lng !== null;
  if ((format === "IN_PERSON" || format === "HYBRID") && !venueName && !address && !hasMapPin) {
    return { field: "venueName", error: msg.inPersonLocationRequired };
  }

  const zoomUrl = typeof input.zoomUrl === "string" ? input.zoomUrl.trim() : "";
  const zoomMeetingId =
    typeof input.zoomMeetingId === "string" ? input.zoomMeetingId.trim() : "";

  if ((format === "ZOOM" || format === "HYBRID") && !zoomUrl && !zoomMeetingId) {
    return {
      field: "zoomUrl",
      error: format === "HYBRID" ? msg.zoomLinkRequiredHybrid : msg.zoomLinkRequiredZoom,
    };
  }

  if (zoomUrl && !isValidZoomUrlInput(zoomUrl)) {
    return { field: "zoomUrl", error: msg.zoomLinkInvalid };
  }

  if (zoomMeetingId && !extractZoomMeetingDigits(zoomMeetingId, null)) {
    return { field: "zoomMeetingId", error: msg.zoomIdInvalid };
  }

  const mediaUrl = typeof input.mediaUrl === "string" ? input.mediaUrl.trim() : "";
  if (mediaUrl && !isValidMediaInput(mediaUrl)) {
    return { field: "mediaUrl", error: msg.mediaUrlInvalid };
  }

  return null;
}

export interface ContactValidationInput {
  firstName?: unknown;
  region?: unknown;
  phone?: unknown;
  email?: unknown;
  lat?: unknown;
  lng?: unknown;
}

export function validateContactInput(
  input: ContactValidationInput,
  locale: AppLocale = "en"
): ValidationIssue<ContactFieldKey> | null {
  const msg = getCommunityDict(locale).myListings;

  const firstName = typeof input.firstName === "string" ? input.firstName.trim() : "";
  if (!firstName) {
    return { field: "firstName", error: msg.contactNameRequired };
  }

  const region = typeof input.region === "string" ? input.region.trim() : "";
  if (!region) {
    return { field: "region", error: msg.contactRegionRequired };
  }

  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";

  if (!phone && !email) {
    return { field: "phone", error: msg.contactPhoneOrEmailRequired };
  }

  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (!PHONE_CHARS_RE.test(phone) || digits.length < 7 || digits.length > 20) {
      return { field: "phone", error: msg.contactPhoneInvalid };
    }
  }

  if (email && !EMAIL_RE.test(email)) {
    return { field: "email", error: msg.contactEmailInvalid };
  }

  const coords = validateCoordinates(input.lat, input.lng);
  if (!coords.valid) {
    return { field: "location", error: msg.coordinatesInvalid };
  }

  return null;
}

export function validateRegionName(
  rawName: unknown,
  locale: AppLocale = "en"
): ValidationIssue<RegionFieldKey> | null {
  const msg = getCommunityDict(locale).myListings;
  const name = typeof rawName === "string" ? rawName.trim().slice(0, 60) : "";
  const slug = slugifyRegion(name);
  if (name.length < 2 || !slug) {
    return { field: "newRegion", error: msg.hometownMinLength };
  }
  return null;
}
