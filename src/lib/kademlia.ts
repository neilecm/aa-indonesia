import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { decryptBuffer, encryptBuffer } from "./crypto";

const CHUNK_SIZE = 32 * 1024; // 32 KB fits safely inside a single Kademlia UDP STORE packet
const MIRROR_DIR = path.join(process.cwd(), "kademlia-data", "mirror");
const LEGACY_MIRROR_DIR = path.join(process.cwd(), "public", "uploads", "kademlia");

export interface KademliaManifest {
  id: string;
  contentType: string;
  totalBytes: number;
  encrypted?: boolean;
  chunks: string[];
  createdAt: string;
}

export interface KademliaNodeStatus {
  url: string;
  online: boolean;
  nodeId?: string;
  udpPort?: number;
  httpPort?: number;
  peersCount?: number;
  storedKeys?: number;
  tombstones?: number;
}

export function getKademliaNodeUrls(): string[] {
  const raw =
    process.env.KADEMLIA_NODES || "http://127.0.0.1:7101,http://127.0.0.1:7102,http://127.0.0.1:7103";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function putChunkToDht(key: string, data: Uint8Array | Buffer): Promise<boolean> {
  const nodes = getKademliaNodeUrls();
  for (const base of nodes) {
    try {
      const res = await fetch(`${base}/kv/${encodeURIComponent(key)}`, {
        method: "PUT",
        body: Buffer.from(data),
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) return true;
    } catch {
      // try next node
    }
  }
  return false;
}

async function getFromDht(key: string): Promise<Buffer | null> {
  const nodes = getKademliaNodeUrls();
  for (const base of nodes) {
    try {
      const res = await fetch(`${base}/kv/${encodeURIComponent(key)}`, {
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        const ab = await res.arrayBuffer();
        return Buffer.from(ab);
      }
    } catch {
      // try next node
    }
  }
  return null;
}

async function deleteFromDht(key: string): Promise<boolean> {
  const nodes = getKademliaNodeUrls();
  let deleted = false;
  for (const base of nodes) {
    try {
      const res = await fetch(`${base}/kv/${encodeURIComponent(key)}`, {
        method: "DELETE",
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        deleted = true;
        break;
      }
    } catch {
      // try next node
    }
  }
  return deleted;
}

/**
 * Encrypts media bytes with AES-256-GCM, then chunks into 32KB UDP-replicable
 * slices across the C++20 Kademlia DHT and local mirror fallback.
 */
export async function kademliaStoreMedia(
  id: string,
  contentType: string,
  bytes: Buffer
): Promise<{ dhtReplicated: boolean; manifest: KademliaManifest }> {
  const encryptedBytes = encryptBuffer(bytes);

  const chunkEntries: { key: string; slice: Buffer }[] = [];
  for (
    let offset = 0, idx = 0;
    offset < encryptedBytes.length;
    offset += CHUNK_SIZE, idx++
  ) {
    chunkEntries.push({
      key: `media:${id}:c${idx}`,
      slice: encryptedBytes.subarray(offset, Math.min(offset + CHUNK_SIZE, encryptedBytes.length)),
    });
  }

  let dhtOk = true;
  for (let i = 0; i < chunkEntries.length; i += 8) {
    const batch = chunkEntries.slice(i, i + 8);
    const results = await Promise.all(batch.map((c) => putChunkToDht(c.key, c.slice)));
    if (results.some((ok) => !ok)) dhtOk = false;
  }

  const chunks = chunkEntries.map((c) => c.key);

  const manifest: KademliaManifest = {
    id,
    contentType,
    totalBytes: bytes.length,
    encrypted: true,
    chunks,
    createdAt: new Date().toISOString(),
  };

  const encryptedManifestBuf = encryptBuffer(Buffer.from(JSON.stringify(manifest), "utf-8"));
  const manifestStored = await putChunkToDht(`media:${id}:manifest`, encryptedManifestBuf);

  // Encrypted local mirror fallback
  await mkdir(MIRROR_DIR, { recursive: true });
  await writeFile(path.join(MIRROR_DIR, `${id}.bin`), encryptedBytes);
  await writeFile(path.join(MIRROR_DIR, `${id}.json`), encryptedManifestBuf);

  return { dhtReplicated: dhtOk && manifestStored, manifest };
}

export async function kademliaReadMedia(
  id: string
): Promise<{ contentType: string; bytes: Buffer } | null> {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return null;

  // 1. Try C++ Kademlia DHT first
  const rawManifestBuf = await getFromDht(`media:${id}:manifest`);
  if (rawManifestBuf) {
    try {
      const manifestBuf = decryptBuffer(rawManifestBuf);
      const manifest = JSON.parse(manifestBuf.toString("utf-8")) as KademliaManifest;
      const parts: Buffer[] = [];
      let allFound = true;
      for (const chunkKey of manifest.chunks) {
        const chunk = await getFromDht(chunkKey);
        if (!chunk) {
          allFound = false;
          break;
        }
        parts.push(chunk);
      }
      if (allFound) {
        return {
          contentType: manifest.contentType,
          bytes: decryptBuffer(Buffer.concat(parts)),
        };
      }
    } catch {
      // fall through to local mirror
    }
  }

  // 2. Fallback to local mirror (or legacy mirror dir)
  for (const dir of [MIRROR_DIR, LEGACY_MIRROR_DIR]) {
    try {
      const [metaBuf, bin] = await Promise.all([
        readFile(path.join(dir, `${id}.json`)),
        readFile(path.join(dir, `${id}.bin`)),
      ]);
      const meta = JSON.parse(decryptBuffer(metaBuf).toString("utf-8")) as KademliaManifest;
      return { contentType: meta.contentType, bytes: decryptBuffer(bin) };
    } catch {
      // try next mirror
    }
  }
  return null;
}

export async function kademliaPutRecord(key: string, payload: unknown): Promise<boolean> {
  const buf = encryptBuffer(Buffer.from(JSON.stringify(payload), "utf-8"));
  return putChunkToDht(key, buf);
}

export async function kademliaDeleteRecord(key: string): Promise<boolean> {
  for (const dir of [MIRROR_DIR, LEGACY_MIRROR_DIR]) {
    await rm(path.join(dir, `${key}.bin`), { force: true }).catch(() => {});
    await rm(path.join(dir, `${key}.json`), { force: true }).catch(() => {});
  }
  return deleteFromDht(key);
}

export async function getKademliaClusterStatus(): Promise<KademliaNodeStatus[]> {
  const nodes = getKademliaNodeUrls();
  return Promise.all(
    nodes.map(async (url) => {
      try {
        const res = await fetch(`${url}/status`, { signal: AbortSignal.timeout(1000) });
        if (!res.ok) return { url, online: false };
        const data = (await res.json()) as Omit<KademliaNodeStatus, "url" | "online">;
        return { url, online: true, ...data };
      } catch {
        return { url, online: false };
      }
    })
  );
}
