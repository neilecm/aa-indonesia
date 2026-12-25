import type { User } from "@prisma/client";
import { decryptText } from "./crypto";

export interface PublicMemberProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  role: string;
  ghostMode: boolean;
  available12Step: boolean;
  availableToSponsor: boolean;
  whatsapp: string | null;
  contactEmail: string | null;
  homeGroup: string | null;
  sobrietyDate: string | null;
  languages: string | null;
  countryCode: string | null;
  locationArea: string | null;
  locationLat: number | null;
  locationLng: number | null;
  locationAddress: string | null;
  showWhatsapp: boolean;
  showEmail: boolean;
  showHomeGroup: boolean;
  showSobrietyDate: boolean;
  showLanguages: boolean;
  showCountry: boolean;
  showLocationArea: boolean;
  isOwnProfile: boolean;
}

/**
 * Enforces Tradition 11 & 12 anonymity rules.
 * - Unauthenticated or unapproved callers receive null.
 * - Private account email and passwordHash are NEVER returned.
 * - Exact street address (locationAddress) and coordinates (locationLat, locationLng) are
 *   NEVER returned to other members — only to the profile owner.
 * - Contact & recovery details are omitted unless the member explicitly enabled their toggle
 *   (or the viewer is viewing their own profile).
 */
export function sanitizeMemberProfile(
  member: User,
  viewer: Pick<User, "id" | "role" | "status"> | null,
  options: { forDirectory?: boolean } = {}
): PublicMemberProfile | null {
  if (!viewer || viewer.status !== "APPROVED") {
    return null;
  }

  const isOwnProfile = viewer.id === member.id;
  const isAdmin = viewer.role === "ADMIN" || viewer.role === "SECRETARY";

  if (options.forDirectory && member.ghostMode && !isOwnProfile && !isAdmin) {
    return null;
  }

  return {
    id: member.id,
    displayName: member.displayName,
    avatarUrl: member.avatarUrl,
    bio: decryptText(member.bio),
    role: member.role,
    ghostMode: member.ghostMode,
    available12Step: member.available12Step,
    availableToSponsor: member.availableToSponsor,
    whatsapp: isOwnProfile || member.showWhatsapp ? decryptText(member.whatsapp) : null,
    contactEmail: isOwnProfile || member.showEmail ? decryptText(member.contactEmail) : null,
    homeGroup: isOwnProfile || member.showHomeGroup ? decryptText(member.homeGroup) : null,
    sobrietyDate: isOwnProfile || member.showSobrietyDate ? decryptText(member.sobrietyDate) : null,
    languages: isOwnProfile || member.showLanguages ? decryptText(member.languages) : null,
    countryCode: isOwnProfile || member.showCountry ? member.countryCode : null,
    locationArea:
      isOwnProfile || member.showLocationArea
        ? member.locationArea ?? member.locationName ?? null
        : null,
    locationLat: isOwnProfile ? member.locationLat ?? member.lat ?? null : null,
    locationLng: isOwnProfile ? member.locationLng ?? member.lng ?? null : null,
    locationAddress: isOwnProfile ? decryptText(member.locationAddress) : null,
    showWhatsapp: member.showWhatsapp,
    showEmail: member.showEmail,
    showHomeGroup: member.showHomeGroup,
    showSobrietyDate: member.showSobrietyDate,
    showLanguages: member.showLanguages,
    showCountry: member.showCountry,
    showLocationArea: member.showLocationArea,
    isOwnProfile,
  };
}
