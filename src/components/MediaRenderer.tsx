"use client";

import { getSafeVideoEmbedUrl } from "@/lib/youtube";

export function MediaRenderer({
  imageUrl,
  videoUrl,
  youtubeUrl,
  alt = "Shared media",
  compact = false,
}: {
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  alt?: string;
  compact?: boolean;
}) {
  const embed = getSafeVideoEmbedUrl(youtubeUrl);
  if (!imageUrl && !videoUrl && !embed) return null;

  const mediaHeight = compact ? "max-h-56" : "max-h-80";

  return (
    <div className="mt-3 space-y-2.5">
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={alt}
          className={`${mediaHeight} max-w-full w-auto rounded-2xl border border-slate-100 object-contain`}
        />
      )}
      {videoUrl && (
        <video
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          className={`${mediaHeight} w-full max-w-full rounded-2xl bg-black`}
        />
      )}
      {embed && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl">
          <iframe
            src={embed}
            title={alt}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
}
