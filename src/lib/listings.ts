export const STALE_LISTING_DAYS = 90;
export const AUTO_HIDE_REPORT_THRESHOLD = 3;

export function getStaleCutoffDate(now = new Date()): Date {
  return new Date(now.getTime() - STALE_LISTING_DAYS * 24 * 60 * 60 * 1000);
}

export function publicListingWhere(now = new Date()) {
  return {
    isActive: true,
    isHiddenByReport: false,
    lastConfirmedAt: { gte: getStaleCutoffDate(now) },
  };
}

/**
 * Extracts latitude and longitude from either a Google Maps URL
 * (e.g. .../@-6.2607,106.8142,17z or ?q=-6.2607,106.8142) or a "lat, lng" string.
 */
export function parseLatLngFromInput(raw: string): { lat: number; lng: number } | null {
  const s = raw.trim();
  if (!s) return null;
  const match = s.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
