import fs from "fs";
import path from "path";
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

const VAULT_PATH = path.join(process.cwd(), ".secrets-vault.json");

type VaultMap = Record<string, { value: string; updatedAt: string }>;

function readVault(): VaultMap {
  try {
    if (!fs.existsSync(VAULT_PATH)) return {};
    const raw = fs.readFileSync(VAULT_PATH, "utf-8");
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as VaultMap;
  } catch {
    return {};
  }
}

function writeVaultEntry(key: string, encryptedValue: string | null): void {
  try {
    const vault = readVault();
    if (!encryptedValue) {
      delete vault[key];
    } else {
      vault[key] = { value: encryptedValue, updatedAt: new Date().toISOString() };
    }
    fs.writeFileSync(VAULT_PATH, JSON.stringify(vault, null, 2), { mode: 0o600 });
  } catch {
    // Non-fatal if filesystem is read-only (e.g., during some test environments)
  }
}

export function isAllowedSettingKey(key: string): boolean {
  return ALLOWED_KEYS.has(key);
}

export async function getSiteSetting(key: string): Promise<string | null> {
  const { value } = await getSiteSettingWithSource(key);
  return value;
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

  // Fallback to encrypted local vault file and auto-restore into SQLite if present
  const vaultEntry = readVault()[key];
  if (vaultEntry?.value) {
    const plain = decryptText(vaultEntry.value);
    if (plain && plain.trim()) {
      try {
        await prisma.siteSetting.upsert({
          where: { key },
          update: { value: vaultEntry.value },
          create: { key, value: vaultEntry.value },
        });
      } catch {
        // Ignore restore race/errors
      }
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
    writeVaultEntry(key, null);
    return;
  }
  const encrypted = encryptText(trimmed);
  if (!encrypted) return;
  await prisma.siteSetting.upsert({
    where: { key },
    update: { value: encrypted },
    create: { key, value: encrypted },
  });
  writeVaultEntry(key, encrypted);
}

export function maskApiKey(value: string | null): string {
  if (!value) return "";
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••••${value.slice(-4)}`;
}
