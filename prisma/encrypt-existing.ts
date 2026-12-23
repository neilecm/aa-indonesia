import "dotenv/config";
import { readdir, readFile } from "fs/promises";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { decryptBuffer, encryptText, isEncryptedBuffer, isEncryptedText } from "../src/lib/crypto";
import { kademliaStoreMedia } from "../src/lib/kademlia";

const prisma = new PrismaClient();

async function main() {
  // 1. Encrypt all existing local/DHT media blobs
  const mirrorDir = path.join(process.cwd(), "public", "uploads", "kademlia");
  let mediaMigrated = 0;
  try {
    const entries = await readdir(mirrorDir);
    for (const file of entries) {
      if (!file.endsWith(".json")) continue;
      const id = file.replace(/\.json$/, "");
      const metaRaw = await readFile(path.join(mirrorDir, `${id}.json`));
      const binRaw = await readFile(path.join(mirrorDir, `${id}.bin`));
      if (isEncryptedBuffer(metaRaw) && isEncryptedBuffer(binRaw)) {
        continue;
      }
      const meta = JSON.parse(decryptBuffer(metaRaw).toString("utf-8")) as {
        contentType?: string;
      };
      const plainBytes = decryptBuffer(binRaw);
      await kademliaStoreMedia(id, meta.contentType || "application/octet-stream", plainBytes);
      mediaMigrated++;
    }
  } catch {
    // mirrorDir may not exist yet
  }

  // 2. Encrypt sensitive User profile contact/recovery fields
  const users = await prisma.user.findMany();
  let usersMigrated = 0;
  for (const u of users) {
    const updates: Record<string, string | null> = {};
    for (const field of [
      "bio",
      "whatsapp",
      "contactEmail",
      "homeGroup",
      "sobrietyDate",
      "languages",
    ] as const) {
      const val = u[field];
      if (val && !isEncryptedText(val)) {
        updates[field] = encryptText(val);
      }
    }
    if (Object.keys(updates).length > 0) {
      await prisma.user.update({ where: { id: u.id }, data: updates });
      usersMigrated++;
    }
  }

  // 3. Encrypt existing ContactInquiry rows
  const inquiries = await prisma.contactInquiry.findMany();
  let inquiriesMigrated = 0;
  for (const inq of inquiries) {
    const updates: Record<string, string> = {};
    if (inq.email && !isEncryptedText(inq.email)) {
      updates.email = encryptText(inq.email) || inq.email;
    }
    if (inq.message && !isEncryptedText(inq.message)) {
      updates.message = encryptText(inq.message) || inq.message;
    }
    if (Object.keys(updates).length > 0) {
      await prisma.contactInquiry.update({ where: { id: inq.id }, data: updates });
      inquiriesMigrated++;
    }
  }

  console.log(
    `Encryption migration complete: ${mediaMigrated} media files, ${usersMigrated} user profiles, ${inquiriesMigrated} contact inquiries.`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
