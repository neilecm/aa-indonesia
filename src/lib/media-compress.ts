import { execFile } from "child_process";
import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export interface CompressedMediaResult {
  bytes: Buffer;
  contentType: string;
  originalBytes: number;
  compressed: boolean;
}

/**
 * Compresses uploaded images (via sharp or ImageMagick, stripping EXIF/GPS metadata
 * for A.A. anonymity) and videos (via ffmpeg H.264 + faststart).
 * Always falls back safely to the original buffer if a tool isn't installed or
 * if the compressed result is not smaller.
 */
export async function compressMedia(
  input: Buffer,
  kind: "image" | "video",
  originalContentType: string
): Promise<CompressedMediaResult> {
  const originalBytes = input.length;

  // Keep animated GIFs or tiny payloads untouched
  if (originalContentType === "image/gif" || originalBytes < 1024) {
    return { bytes: input, contentType: originalContentType, originalBytes, compressed: false };
  }

  if (kind === "image") {
    return compressImage(input, originalContentType);
  }
  return compressVideo(input, originalContentType);
}

async function compressImage(
  input: Buffer,
  originalContentType: string
): Promise<CompressedMediaResult> {
  const originalBytes = input.length;

  // 1. Try sharp first (in-process, strips EXIF/GPS by default, auto-rotates)
  try {
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default;
    const out = await sharpFn(input)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();

    if (out.length > 0 && out.length < originalBytes) {
      return {
        bytes: out,
        contentType: "image/webp",
        originalBytes,
        compressed: true,
      };
    }
  } catch {
    // Fall back to ImageMagick convert if sharp isn't available or format unsupported
  }

  // 2. Fallback to ImageMagick `convert` (strip metadata + resize + webp)
  let tmpDir = "";
  try {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), "aa-img-"));
    const inPath = path.join(tmpDir, "in.bin");
    const outPath = path.join(tmpDir, "out.webp");
    await writeFile(inPath, input);
    await execFileAsync("convert", [
      inPath,
      "-auto-orient",
      "-strip",
      "-resize",
      "1600x1600>",
      "-quality",
      "80",
      outPath,
    ]);
    const out = await readFile(outPath);
    if (out.length > 0 && out.length < originalBytes) {
      return {
        bytes: out,
        contentType: "image/webp",
        originalBytes,
        compressed: true,
      };
    }
  } catch {
    // Keep original
  } finally {
    if (tmpDir) await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  return { bytes: input, contentType: originalContentType, originalBytes, compressed: false };
}

async function compressVideo(
  input: Buffer,
  originalContentType: string
): Promise<CompressedMediaResult> {
  const originalBytes = input.length;
  let tmpDir = "";

  try {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), "aa-vid-"));
    const inPath = path.join(tmpDir, "input.bin");
    const outPath = path.join(tmpDir, "output.mp4");
    await writeFile(inPath, input);

    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-i",
        inPath,
        "-vf",
        "scale='min(1280,iw)':-2",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "28",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-c:a",
        "aac",
        "-b:a",
        "96k",
        outPath,
      ],
      { timeout: 60_000 }
    );

    const out = await readFile(outPath);
    if (out.length > 0 && out.length < originalBytes) {
      return {
        bytes: out,
        contentType: "video/mp4",
        originalBytes,
        compressed: true,
      };
    }
  } catch {
    // Keep original if ffmpeg unavailable or synthetic test payload
  } finally {
    if (tmpDir) await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  return { bytes: input, contentType: originalContentType, originalBytes, compressed: false };
}
