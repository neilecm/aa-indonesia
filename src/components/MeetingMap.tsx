"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps, type GoogleMarkerInstance } from "@/lib/google-maps-loader";
import type { Locale } from "@/lib/i18n";

export interface MapMarkerItem {
  id: string;
  title: string;
  venueName?: string | null;
  address?: string | null;
  time24?: string | null;
  dayLabel?: string | null;
  lat: number;
  lng: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function MeetingMap({
  markers,
  locale,
}: {
  markers: MapMarkerItem[];
  locale: Locale;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mapState, setMapState] = useState<"loading" | "ready" | "fallback">("loading");

  useEffect(() => {
    if (markers.length === 0) return;

    let cancelled = false;
    const createdMarkers: GoogleMarkerInstance[] = [];

    (async () => {
      const maps = await loadGoogleMaps();
      if (cancelled) return;
      if (!maps || !containerRef.current) {
        setMapState("fallback");
        return;
      }

      const center = { lat: markers[0].lat, lng: markers[0].lng };
      const map = new maps.Map(containerRef.current, {
        center,
        zoom: markers.length > 1 ? 6 : 14,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });

      const infoWindow = new maps.InfoWindow();
      const bounds = new maps.LatLngBounds();

      for (const m of markers) {
        const pos = { lat: m.lat, lng: m.lng };
        bounds.extend(pos);
        const marker = new maps.Marker({
          position: pos,
          map,
          title: m.title,
        });
        marker.addListener("click", () => {
          const mapsUrl = `https://maps.google.com/?q=${m.lat},${m.lng}`;
          const timeLine =
            m.dayLabel || m.time24
              ? `<div style="font-size:12px;color:#444746;margin-top:2px;">${escapeHtml(
                  [m.dayLabel, m.time24].filter(Boolean).join(" • ")
                )}</div>`
              : "";
          const venueLine = m.venueName
            ? `<div style="font-size:12px;font-weight:600;color:#1f1f1f;margin-top:4px;">${escapeHtml(m.venueName)}</div>`
            : "";
          const addrLine = m.address
            ? `<div style="font-size:12px;color:#444746;margin-top:2px;">${escapeHtml(m.address)}</div>`
            : "";
          const openLabel = locale === "id" ? "Buka di Google Maps" : "Open in Google Maps";
          infoWindow.setContent(
            `<div style="max-width:240px;font-family:sans-serif;line-height:1.4;">
              <div style="font-size:13px;font-weight:700;color:#0b57d0;">${escapeHtml(m.title)}</div>
              ${timeLine}
              ${venueLine}
              ${addrLine}
              <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:8px;padding:4px 10px;border-radius:999px;background:#0b57d0;color:#fff;font-size:11px;font-weight:600;text-decoration:none;">${openLabel}</a>
            </div>`
          );
          infoWindow.open({ anchor: marker, map });
        });
        createdMarkers.push(marker);
      }

      if (markers.length > 1) {
        map.fitBounds(bounds, 48);
      }

      setMapState("ready");
    })();

    return () => {
      cancelled = true;
      for (const m of createdMarkers) {
        m.setMap(null);
      }
    };
  }, [markers, locale]);

  if (markers.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span className="h-2 w-2 rounded-full bg-[#0b57d0]" />
          {locale === "id" ? "Peta Lokasi Pertemuan Tatap Muka" : "In-Person Meeting Venues Map"}
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          {mapState === "ready"
            ? "Google Maps"
            : mapState === "loading"
            ? locale === "id" ? "Memuat peta..." : "Loading map..."
            : locale === "id" ? "Tautan Google Maps" : "Google Maps Links"}
        </span>
      </div>

      {mapState !== "fallback" && (
        <div
          ref={containerRef}
          className={`w-full bg-slate-100 ${mapState === "ready" ? "h-72" : "h-32"}`}
        />
      )}

      {mapState === "fallback" && (
        <div className="divide-y divide-slate-100 p-3">
          {markers.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
              <div>
                <div className="font-semibold text-[#1f1f1f]">{m.title}</div>
                {(m.venueName || m.address) && (
                  <div className="text-[#444746]">
                    {[m.venueName, m.address].filter(Boolean).join(" — ")}
                  </div>
                )}
              </div>
              <a
                href={`https://maps.google.com/?q=${m.lat},${m.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#e8f0fe] px-3 py-1 font-semibold text-[#0b57d0] hover:bg-[#d3e3fd]"
              >
                {locale === "id" ? "Buka di Google Maps" : "Open in Google Maps"}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
