import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const MAGIC_HEADER = Buffer.from("AAENC01\0", "ascii"); // 8 bytes
const IV_BYTES = 12;
const TAG_BYTES = 16;
const TEXT_PREFIX = "enc:v1:";

let cachedKey: Buffer | null = null;

function getEncryptionKey(): Buffer {
  if (cachedKey) return cachedKey;
  const rawSecret = process.env.MEDIA_ENCRYPTION_KEY || process.env.AUTH_SECRET;
  if (!rawSecret) {
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
      throw new Error("MEDIA_ENCRYPTION_KEY or AUTH_SECRET must be set in production.");
    }
    cachedKey = createHash("sha256")
      .update("aa-indonesia-dev-secret-change-in-production-32chars", "utf-8")
      .digest();
    return cachedKey;
  }
  cachedKey = createHash("sha256").update(rawSecret, "utf-8").digest();
  return cachedKey;
}

export function isEncryptedBuffer(buf: Buffer): boolean {
  return (
    buf.length > MAGIC_HEADER.length + IV_BYTES + TAG_BYTES &&
    buf.subarray(0, MAGIC_HEADER.length).equals(MAGIC_HEADER)
  );
}

/**
 * Encrypts binary media/data using AES-256-GCM before storing in Kademlia DHT or disk.
 */
export function encryptBuffer(plaintext: Buffer): Buffer {
  if (isEncryptedBuffer(plaintext)) return plaintext;
  const key = getEncryptionKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([MAGIC_HEADER, iv, authTag, ciphertext]);
}

/**
 * Decrypts AES-256-GCM protected binary payloads. Safely returns legacy unencrypted
 * buffers unchanged if they predate encryption rollout.
 */
export function decryptBuffer(payload: Buffer): Buffer {
  if (!isEncryptedBuffer(payload)) {
    return payload;
  }
  const key = getEncryptionKey();
  const ivStart = MAGIC_HEADER.length;
  const tagStart = ivStart + IV_BYTES;
  const ctStart = tagStart + TAG_BYTES;

  const iv = payload.subarray(ivStart, tagStart);
  const authTag = payload.subarray(tagStart, ctStart);
  const ciphertext = payload.subarray(ctStart);

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

export function isEncryptedText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(TEXT_PREFIX);
}

export function encryptText(plaintext: string | null | undefined): string | null {
  if (plaintext == null) return null;
  const trimmed = plaintext.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(TEXT_PREFIX)) return trimmed;

  const key = getEncryptionKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(Buffer.from(trimmed, "utf-8")), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${TEXT_PREFIX}${iv.toString("base64")}.${tag.toString("base64")}.${ct.toString("base64")}`;
}

export function decryptText(ciphertext: string | null | undefined): string | null {
  if (ciphertext == null) return null;
  if (!ciphertext.startsWith(TEXT_PREFIX)) return ciphertext;

  try {
    const parts = ciphertext.slice(TEXT_PREFIX.length).split(".");
    if (parts.length !== 3) return null;
    const [ivB64, tagB64, ctB64] = parts;
    const key = getEncryptionKey();
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivB64, "base64")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(ctB64, "base64")),
      decipher.final(),
    ]);
    return plain.toString("utf-8");
  } catch {
    return null;
  }
}
