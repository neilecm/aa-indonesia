import { getSafeVideoEmbedUrl } from "./youtube";

export const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // 25 MB

const IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const VIDEO_MIMES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
  "video/ogg",
]);

const IMAGE_EXTS = /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i;
const VIDEO_EXTS = /\.(mp4|webm|mov|m4v|ogv)$/i;

export function detectUploadedMediaKind(
  file: File
): { kind: "image" | "video"; contentType: string } | null {
  const mime = (file.type || "").toLowerCase();
  const name = file.name || "";

  if (IMAGE_MIMES.has(mime) || mime.startsWith("image/") || IMAGE_EXTS.test(name)) {
    return { kind: "image", contentType: mime || "image/jpeg" };
  }
  if (VIDEO_MIMES.has(mime) || mime.startsWith("video/") || VIDEO_EXTS.test(name)) {
    return { kind: "video", contentType: mime || "video/mp4" };
  }
  return null;
}

/**
 * Classifies a pasted media/video URL into imageUrl, videoUrl, or safe YouTube/Vimeo embed.
 * Rejects unsafe protocols (e.g. javascript:).
 */
export function classifyMediaUrl(rawUrl: string | undefined | null): {
  imageUrl: string | null;
  videoUrl: string | null;
  youtubeUrl: string | null;
  error?: string;
} {
  if (!rawUrl || !rawUrl.trim()) {
    return { imageUrl: null, videoUrl: null, youtubeUrl: null };
  }

  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith("/api/media/") ||
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("/venues/")
  ) {
    return { imageUrl: trimmed, videoUrl: null, youtubeUrl: null };
  }

  const embed = getSafeVideoEmbedUrl(trimmed);
  if (embed) {
    return { imageUrl: null, videoUrl: null, youtubeUrl: embed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        imageUrl: null,
        videoUrl: null,
        youtubeUrl: null,
        error: "Only http(s) URLs are allowed.",
      };
    }

    if (VIDEO_EXTS.test(parsed.pathname)) {
      return { imageUrl: null, videoUrl: trimmed, youtubeUrl: null };
    }
    // Treat direct image links (or CDN image URLs) safely as external imageUrl
    return { imageUrl: trimmed, videoUrl: null, youtubeUrl: null };
  } catch {
    return {
      imageUrl: null,
      videoUrl: null,
      youtubeUrl: null,
      error: "Please enter a valid https:// URL or upload an image/video file.",
    };
  }
}

/**
 * Resolves uploaded Kademlia/local media URLs together with optional pasted
 * image, video, or YouTube/Vimeo URLs via one uniform path.
 */
export function resolveMediaAttachments(input: {
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
}): {
  imageUrl: string | null;
  videoUrl: string | null;
  youtubeUrl: string | null;
  error?: string;
} {
  const uploadedImage =
    input.imageUrl?.startsWith("/api/media/") || input.imageUrl?.startsWith("/uploads/")
      ? input.imageUrl
      : null;
  const uploadedVideo = input.videoUrl?.startsWith("/api/media/") ? input.videoUrl : null;

  const classified = classifyMediaUrl(
    input.youtubeUrl || input.imageUrl || input.videoUrl
  );

  // When an uploaded file is present, prioritize it and ignore any conflicting/invalid URL text.
  if (uploadedImage || uploadedVideo) {
    const extraEmbed = input.youtubeUrl ? classifyMediaUrl(input.youtubeUrl) : null;
    return {
      imageUrl: uploadedImage,
      videoUrl: uploadedVideo,
      youtubeUrl: extraEmbed && !extraEmbed.error ? extraEmbed.youtubeUrl : null,
    };
  }

  if (classified.error) {
    return classified;
  }

  return {
    imageUrl: classified.imageUrl,
    videoUrl: classified.videoUrl,
    youtubeUrl: classified.youtubeUrl,
  };
}
