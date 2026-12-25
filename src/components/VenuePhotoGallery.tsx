"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import type { VenuePhotoItem } from "@/lib/venue-photos";

export function VenuePhotoGallery({
  photos,
  locale,
}: {
  photos: VenuePhotoItem[];
  locale: "en" | "id";
}) {
  const orderedPhotos = useMemo(() => {
    if (photos.length === 0) return [];
    const cover = photos.find((p) => p.isCover) ?? photos[0];
    const rest = photos.filter((p) => p.id !== cover.id);
    return [cover, ...rest];
  }, [photos]);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const goPrev = useCallback(() => {
    setLightboxIndex((idx) => {
      if (idx === null || orderedPhotos.length === 0) return null;
      return (idx - 1 + orderedPhotos.length) % orderedPhotos.length;
    });
  }, [orderedPhotos.length]);
  const goNext = useCallback(() => {
    setLightboxIndex((idx) => {
      if (idx === null || orderedPhotos.length === 0) return null;
      return (idx + 1) % orderedPhotos.length;
    });
  }, [orderedPhotos.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, closeLightbox, goPrev, goNext]);

  if (orderedPhotos.length === 0) {
    return null;
  }

  const coverPhoto = orderedPhotos[0];
  const thumbPhotos = orderedPhotos.slice(0, 4);
  const extraCount = orderedPhotos.length > 4 ? orderedPhotos.length - 4 : 0;
  const activePhoto = lightboxIndex !== null ? orderedPhotos[lightboxIndex] : null;

  const viewAllLabel =
    locale === "id"
      ? `Lihat semua ${orderedPhotos.length} foto`
      : `View all ${orderedPhotos.length} photos`;
  const closeLabel = locale === "id" ? "Tutup" : "Close";

  return (
    <>
      <div className="flex flex-col gap-1.5 bg-slate-100 p-1.5 lg:col-span-5">
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          className="group relative block w-full overflow-hidden rounded-2xl text-left focus:outline-none focus:ring-2 focus:ring-[#0b57d0]"
          aria-label={viewAllLabel}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverPhoto.url}
            alt={coverPhoto.caption || "KOI Kemang in South Jakarta — Saturday A.A. meeting venue"}
            className="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.02] sm:h-64"
          />
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition group-hover:bg-black/90">
            <Images className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{viewAllLabel}</span>
          </span>
        </button>

        {thumbPhotos.length > 1 && (
          <div className="grid grid-cols-4 gap-1.5">
            {thumbPhotos.map((photo, idx) => {
              const isLastWithExtra = idx === 3 && extraCount > 0;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative overflow-hidden rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0b57d0]"
                  aria-label={photo.caption || `Photo ${idx + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={photo.caption || `KOI Kemang photo ${idx + 1}`}
                    className="h-16 w-full object-cover transition group-hover:opacity-90 sm:h-20"
                  />
                  {isLastWithExtra && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-bold text-white">
                      +{extraCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="KOI Kemang photo album"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-4 text-white"
          onClick={closeLightbox}
        >
          {/* Top bar */}
          <div
            className="mx-auto flex w-full max-w-5xl items-center justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
              {lightboxIndex + 1} / {orderedPhotos.length}
            </span>
            <button
              type="button"
              onClick={closeLightbox}
              aria-label={closeLabel}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
              <span>{closeLabel}</span>
            </button>
          </div>

          {/* Main image + prev/next */}
          <div
            className="relative mx-auto flex w-full max-w-5xl flex-1 items-center justify-center py-4"
            onClick={(e) => e.stopPropagation()}
          >
            {orderedPhotos.length > 1 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo"
                className="absolute left-1 z-10 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/85 sm:left-3"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <div className="flex max-h-[70vh] flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto.url}
                alt={activePhoto.caption || `KOI Kemang photo ${lightboxIndex + 1}`}
                className="max-h-[64vh] w-auto max-w-full rounded-xl object-contain"
              />
              {activePhoto.caption && (
                <p className="mt-2.5 max-w-2xl text-center text-xs text-slate-200">
                  {activePhoto.caption}
                </p>
              )}
            </div>

            {orderedPhotos.length > 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo"
                className="absolute right-1 z-10 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/85 sm:right-3"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Bottom thumbnail strip */}
          {orderedPhotos.length > 1 && (
            <div
              className="mx-auto flex w-full max-w-3xl items-center justify-center gap-2 overflow-x-auto pb-1"
              onClick={(e) => e.stopPropagation()}
            >
              {orderedPhotos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Jump to photo ${idx + 1}`}
                  className={`shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    idx === lightboxIndex
                      ? "border-white opacity-100"
                      : "border-transparent opacity-55 hover:opacity-90"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={photo.caption || `Thumbnail ${idx + 1}`}
                    className="h-12 w-16 object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
