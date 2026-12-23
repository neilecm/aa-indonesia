export interface ClientCompressionResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  compressed: boolean;
}

export interface UploadedMediaResult {
  id: string;
  url: string;
  kind: "image" | "video";
  contentType: string;
  clientOriginalBytes: number;
  clientCompressedBytes: number;
  clientCompressed: boolean;
  bytes: number;
  compressed: boolean;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function replaceExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, "") || "upload";
  return `${base}.${ext}`;
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Compresses an image file directly in the browser using Canvas (resizing to maxDimension
 * and re-encoding to WebP/JPEG while stripping EXIF/GPS metadata before upload).
 */
export async function compressImageInBrowser(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<ClientCompressionResult> {
  const originalBytes = file.size;
  const fallback: ClientCompressionResult = {
    file,
    originalBytes,
    compressedBytes: originalBytes,
    compressed: false,
  };

  if (
    typeof document === "undefined" ||
    file.type === "image/gif" ||
    originalBytes < 4096
  ) {
    return fallback;
  }

  const maxDimension = options?.maxDimension ?? 1600;
  const quality = options?.quality ?? 0.8;

  let objectUrl = "";
  let bitmap: ImageBitmap | null = null;

  try {
    let width = 0;
    let height = 0;
    let drawSource: CanvasImageSource | null = null;

    if (typeof createImageBitmap === "function") {
      try {
        bitmap = await createImageBitmap(file);
        width = bitmap.width;
        height = bitmap.height;
        drawSource = bitmap;
      } catch {
        bitmap = null;
      }
    }

    if (!drawSource) {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = objectUrl;
      });
      width = img.naturalWidth;
      height = img.naturalHeight;
      drawSource = img;
    }

    if (!width || !height) return fallback;

    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return fallback;

    ctx.drawImage(drawSource, 0, 0, targetW, targetH);

    let blob = await canvasToBlob(canvas, "image/webp", quality);
    let ext = "webp";
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", quality);
      ext = "jpg";
    }

    if (blob && blob.size > 0 && blob.size < originalBytes) {
      const compressedFile = new File([blob], replaceExtension(file.name, ext), {
        type: blob.type,
        lastModified: Date.now(),
      });
      return {
        file: compressedFile,
        originalBytes,
        compressedBytes: compressedFile.size,
        compressed: true,
      };
    }

    return fallback;
  } catch {
    return fallback;
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

function pickSupportedVideoMime(): { mimeType: string; ext: string } | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
    { mimeType: "video/mp4", ext: "mp4" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return null;
}

/**
 * Compresses short/medium videos directly in the browser via Canvas + MediaRecorder
 * (downscaling to <= 720p at ~900 kbps) before uploading to the server.
 * Safely falls back to the original file for unsupported browsers, synthetic payloads,
 * or clips longer than maxDurationSec (which server-side ffmpeg will handle).
 */
export async function compressVideoInBrowser(
  file: File,
  options?: { maxDimension?: number; maxDurationSec?: number; videoBitsPerSecond?: number }
): Promise<ClientCompressionResult> {
  const originalBytes = file.size;
  const fallback: ClientCompressionResult = {
    file,
    originalBytes,
    compressedBytes: originalBytes,
    compressed: false,
  };

  if (typeof document === "undefined" || originalBytes < 32 * 1024) {
    return fallback;
  }

  const chosen = pickSupportedVideoMime();
  if (!chosen) return fallback;

  const maxDimension = options?.maxDimension ?? 720;
  const maxDurationSec = options?.maxDurationSec ?? 45;
  const videoBitsPerSecond = options?.videoBitsPerSecond ?? 900_000;

  let objectUrl = "";
  let rafId = 0;
  let safetyTimer: ReturnType<typeof setTimeout> | null = null;
  let canvasStream: MediaStream | null = null;

  try {
    objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Video metadata timeout")), 5000);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error("Video load error"));
      };
    });

    const duration = video.duration;
    if (
      !Number.isFinite(duration) ||
      duration <= 0 ||
      duration > maxDurationSec ||
      !video.videoWidth ||
      !video.videoHeight
    ) {
      return fallback;
    }

    const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(2, Math.round(video.videoWidth * scale) & ~1);
    const height = Math.max(2, Math.round(video.videoHeight * scale) & ~1);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx || typeof canvas.captureStream !== "function") return fallback;

    canvasStream = canvas.captureStream(24);
    const captureCapable = video as HTMLVideoElement & {
      captureStream?: () => MediaStream;
      mozCaptureStream?: () => MediaStream;
    };
    const sourceStream =
      typeof captureCapable.captureStream === "function"
        ? captureCapable.captureStream()
        : typeof captureCapable.mozCaptureStream === "function"
          ? captureCapable.mozCaptureStream()
          : null;

    if (sourceStream) {
      for (const audioTrack of sourceStream.getAudioTracks()) {
        canvasStream.addTrack(audioTrack);
      }
    }

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(canvasStream, {
      mimeType: chosen.mimeType,
      videoBitsPerSecond,
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const recordedBlob = await new Promise<Blob | null>((resolve) => {
      recorder.onstop = () => {
        if (chunks.length === 0) {
          resolve(null);
          return;
        }
        resolve(new Blob(chunks, { type: chosen.mimeType.split(";")[0] }));
      };
      recorder.onerror = () => resolve(null);

      const drawFrame = () => {
        if (!video.paused && !video.ended) {
          ctx.drawImage(video, 0, 0, width, height);
          rafId = requestAnimationFrame(drawFrame);
        }
      };

      video.onended = () => {
        cancelAnimationFrame(rafId);
        if (recorder.state !== "inactive") recorder.stop();
      };

      safetyTimer = setTimeout(() => {
        cancelAnimationFrame(rafId);
        video.pause();
        if (recorder.state !== "inactive") recorder.stop();
      }, Math.min((duration + 4) * 1000, 50_000));

      recorder.start(250);
      video
        .play()
        .then(() => {
          ctx.drawImage(video, 0, 0, width, height);
          rafId = requestAnimationFrame(drawFrame);
        })
        .catch(() => {
          if (recorder.state !== "inactive") recorder.stop();
        });
    });

    if (recordedBlob && recordedBlob.size > 0 && recordedBlob.size < originalBytes) {
      const compressedFile = new File(
        [recordedBlob],
        replaceExtension(file.name, chosen.ext),
        { type: recordedBlob.type || `video/${chosen.ext}`, lastModified: Date.now() }
      );
      return {
        file: compressedFile,
        originalBytes,
        compressedBytes: compressedFile.size,
        compressed: true,
      };
    }

    return fallback;
  } catch {
    return fallback;
  } finally {
    if (safetyTimer) clearTimeout(safetyTimer);
    cancelAnimationFrame(rafId);
    canvasStream?.getTracks().forEach((t) => t.stop());
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export async function compressMediaInBrowser(
  file: File,
  options?: { maxDimension?: number }
): Promise<ClientCompressionResult> {
  const mime = (file.type || "").toLowerCase();
  const name = file.name.toLowerCase();

  if (mime.startsWith("image/") || /\.(jpe?g|png|webp|avif|bmp)$/i.test(name)) {
    return compressImageInBrowser(file, { maxDimension: options?.maxDimension });
  }
  if (mime.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv)$/i.test(name)) {
    return compressVideoInBrowser(file, { maxDimension: options?.maxDimension ?? 720 });
  }
  return {
    file,
    originalBytes: file.size,
    compressedBytes: file.size,
    compressed: false,
  };
}

/**
 * Compresses an image or video in the browser FIRST, then uploads it to
 * `/api/community/upload` where server compression and Kademlia DHT storage run.
 */
export async function compressAndUploadMedia(
  file: File,
  options?: { maxDimension?: number; onStage?: (stage: string) => void }
): Promise<UploadedMediaResult> {
  options?.onStage?.("Compressing media in browser...");
  const clientRes = await compressMediaInBrowser(file, {
    maxDimension: options?.maxDimension,
  });

  if (clientRes.compressed) {
    const savedPct = Math.round(
      ((clientRes.originalBytes - clientRes.compressedBytes) / clientRes.originalBytes) * 100
    );
    options?.onStage?.(
      `Uploading (${formatBytes(clientRes.originalBytes)} -> ${formatBytes(clientRes.compressedBytes)}, saved ${savedPct}%)...`
    );
  } else {
    options?.onStage?.(`Uploading (${formatBytes(clientRes.file.size)})...`);
  }

  const fd = new FormData();
  fd.append("file", clientRes.file);

  const res = await fetch("/api/community/upload", { method: "POST", body: fd });
  const data = (await res.json()) as {
    error?: string;
    id?: string;
    url?: string;
    kind?: "image" | "video";
    contentType?: string;
    bytes?: number;
    compressed?: boolean;
  };

  if (!res.ok || !data.url || !data.id || !data.kind) {
    throw new Error(data.error || "Media upload failed.");
  }

  return {
    id: data.id,
    url: data.url,
    kind: data.kind,
    contentType: data.contentType || clientRes.file.type,
    clientOriginalBytes: clientRes.originalBytes,
    clientCompressedBytes: clientRes.compressedBytes,
    clientCompressed: clientRes.compressed,
    bytes: data.bytes ?? clientRes.compressedBytes,
    compressed: Boolean(data.compressed),
  };
}
