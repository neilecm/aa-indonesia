import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { kademliaStoreMedia } from "@/lib/kademlia";
import { detectUploadedMediaKind, MAX_MEDIA_BYTES } from "@/lib/media";
import { compressMedia } from "@/lib/media-compress";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Approved member login required." }, { status: 401 });
  }

  const rl = checkRateLimit(`upload:${user.id}`, 40, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit reached. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file || file.size === 0) {
      return NextResponse.json({ error: "Please choose an image or video file." }, { status: 400 });
    }

    if (file.size > MAX_MEDIA_BYTES) {
      return NextResponse.json({ error: "File must be 25MB or smaller." }, { status: 400 });
    }

    const detected = detectUploadedMediaKind(file);
    if (!detected) {
      return NextResponse.json(
        { error: "Supported formats: JPG, PNG, WebP, GIF, MP4, WebM, MOV." },
        { status: 400 }
      );
    }

    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    const rawBytes = Buffer.from(await file.arrayBuffer());
    const result = await compressMedia(rawBytes, detected.kind, detected.contentType);
    const { dhtReplicated } = await kademliaStoreMedia(id, result.contentType, result.bytes);

    return NextResponse.json(
      {
        id,
        url: `/api/media/${id}`,
        kind: detected.kind,
        contentType: result.contentType,
        originalBytes: result.originalBytes,
        bytes: result.bytes.length,
        compressed: result.compressed,
        dhtReplicated,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Media upload failed." }, { status: 500 });
  }
}
