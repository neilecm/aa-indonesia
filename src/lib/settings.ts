import { decryptText, encryptText } from "./crypto";
import { prisma } from "./prisma";

export interface ApiKeyDefinition {
  key: string;
  label: string;
  description: string;
  placeholder: string;
}

export const API_KEY_DEFINITIONS: ApiKeyDefinition[] = [
  {
    key: "GOOGLE_MAPS_API_KEY",
    label: "Google Maps API Key",
    description:
      "Used by the location pin picker to search venues, cafés, and addresses (Places API + Geocoding API).",
    placeholder: "AIzaSy...",
  },
];

const ALLOWED_KEYS = new Set([
  ...API_KEY_DEFINITIONS.map((d) => d.key),
  "ZOOM_ACCOUNT_ID",
  "ZOOM_CLIENT_ID",
  "ZOOM_CLIENT_SECRET",
  "TEAMS_TENANT_ID",
  "TEAMS_CLIENT_ID",
  "TEAMS_CLIENT_SECRET",
  "TEAMS_ORGANIZER_USER_ID",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
  "RESEND_API_KEY",
  "EMAIL_FROM",
]);

export function isAllowedSettingKey(key: string): boolean {
  return ALLOWED_KEYS.has(key);
}

export async function getSiteSetting(key: string): Promise<string | null> {
  const row = await prisma.siteSetting.findUnique({ where: { key } });
  if (row?.value) {
    const plain = decryptText(row.value);
    if (plain && plain.trim()) return plain.trim();
  }
  const envVal = process.env[key];
  if (envVal && envVal.trim()) return envVal.trim();
  if (key === "GOOGLE_MAPS_API_KEY" && process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim()) {
    return process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY.trim();
  }
  return null;
}

export async function getSiteSettingWithSource(key: string): Promise<{
  value: string | null;
  source: "database" | "env" | "none";
}> {
  const row = await prisma.siteSetting.findUnique({ where: { key } });
  if (row?.value) {
    const plain = decryptText(row.value);
    if (plain && plain.trim()) {
      return { value: plain.trim(), source: "database" };
    }
  }
  const envVal =
    process.env[key]?.trim() ||
    (key === "GOOGLE_MAPS_API_KEY" ? process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() : undefined);
  if (envVal) {
    return { value: envVal, source: "env" };
  }
  return { value: null, source: "none" };
}

export async function setSiteSetting(key: string, rawValue: string | null): Promise<void> {
  const trimmed = rawValue?.trim() ?? "";
  if (!trimmed) {
    await prisma.siteSetting.deleteMany({ where: { key } });
    return;
  }
  const encrypted = encryptText(trimmed);
  if (!encrypted) return;
  await prisma.siteSetting.upsert({
    where: { key },
    update: { value: encrypted },
    create: { key, value: encrypted },
  });
}

export function maskApiKey(value: string | null): string {
  if (!value) return "";
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••••${value.slice(-4)}`;
}
