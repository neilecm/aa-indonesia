"use client";

import { useEffect, useRef, useState } from "react";
import {
  loadGoogleMapsWithStatus,
  reverseGeocodeCoords,
  searchPlaceOrGeocode,
  type GoogleMapInstance,
  type GoogleMapMouseEvent,
  type GoogleMapsNamespace,
  type GoogleMarkerInstance,
} from "@/lib/google-maps-loader";
import { parseLatLngFromInput } from "@/lib/listings";

interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
}

export function MapPinPicker({
  lat,
  lng,
  onChange,
  onLocationNameSelect,
  onLocationDetails,
  defaultSearch = "",
  label = "Google Maps Location Pin (Search Address or Click Map to Drop Pin)",
}: {
  lat: string;
  lng: string;
  onChange: (nextLat: string, nextLng: string) => void;
  onLocationNameSelect?: (name: string) => void;
  onLocationDetails?: (details: { address: string | null; area: string | null }) => void;
  defaultSearch?: string;
  label?: string;
}) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [error, setError] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [mapReady, setMapReady] = useState<"idle" | "loading" | "ready" | "fallback">("idle");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<GoogleMapInstance | null>(null);
  const mapsNamespaceRef = useRef<GoogleMapsNamespace | null>(null);
  const markerRef = useRef<GoogleMarkerInstance | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onLocationDetailsRef = useRef(onLocationDetails);
  onLocationDetailsRef.current = onLocationDetails;

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  const hasCoords =
    lat.trim() !== "" &&
    lng.trim() !== "" &&
    !Number.isNaN(parsedLat) &&
    !Number.isNaN(parsedLng);

  useEffect(() => {
    if (!showMap) {
      setMapReady("idle");
      return;
    }

    let cancelled = false;
    setMapReady("loading");

    (async () => {
      const loaded = await loadGoogleMapsWithStatus();
      if (cancelled) return;
      if (loaded.status !== "ready" || !loaded.maps || !containerRef.current) {
        setMapReady("fallback");
        return;
      }
      const maps = loaded.maps;
      mapsNamespaceRef.current = maps;

      const center = hasCoords ? { lat: parsedLat, lng: parsedLng } : { lat: -6.2088, lng: 106.8456 };
      const map = new maps.Map(containerRef.current, {
        center,
        zoom: hasCoords ? 15 : 11,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });
      mapRef.current = map;

      if (hasCoords) {
        markerRef.current = new maps.Marker({
          position: center,
          map,
          draggable: true,
        });
      }

      map.addListener("click", (e: GoogleMapMouseEvent) => {
        if (!e.latLng) return;
        const rawLat = e.latLng.lat();
        const rawLng = e.latLng.lng();
        const nextLat = rawLat.toFixed(6);
        const nextLng = rawLng.toFixed(6);
        onChangeRef.current(nextLat, nextLng);

        if (markerRef.current) {
          markerRef.current.setPosition(e.latLng);
        } else {
          markerRef.current = new maps.Marker({
            position: e.latLng,
            map,
            draggable: true,
          });
        }

        if (onLocationDetailsRef.current) {
          void reverseGeocodeCoords(maps, rawLat, rawLng).then((details) => {
            onLocationDetailsRef.current?.({
              address: details.formattedAddress,
              area: details.area,
            });
          });
        }
      });

      setMapReady("ready");
    })();

    return () => {
      cancelled = true;
      if (markerRef.current) {
        markerRef.current.setMap(null);
        markerRef.current = null;
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap]);

  useEffect(() => {
    if (!showMap || !mapRef.current || !hasCoords || !window.google?.maps) return;
    const target = { lat: parsedLat, lng: parsedLng };
    mapRef.current.setCenter(target);
    mapRef.current.setZoom(15);
    if (markerRef.current) {
      markerRef.current.setPosition(target);
    } else {
      markerRef.current = new window.google.maps.Marker({
        position: target,
        map: mapRef.current,
      });
    }
  }, [lat, lng, showMap, hasCoords, parsedLat, parsedLng]);

  async function searchAddress() {
    const trimmed = query.trim();
    if (!trimmed) return;
    setError("");
    setResults([]);

    const direct = parseLatLngFromInput(trimmed);
    if (direct) {
      onChange(direct.lat.toFixed(6), direct.lng.toFixed(6));
      setShowMap(true);
      return;
    }

    setSearching(true);
    try {
      const loaded = await loadGoogleMapsWithStatus();
      if (loaded.status === "unconfigured") {
        setError("Google Maps API key not configured in /admin — enter coordinates manually or paste a Google Maps link.");
        setShowMap(true);
        return;
      }
      if (loaded.status !== "ready" || !loaded.maps) {
        setError(loaded.error || "Google Maps failed to load. You can still enter coordinates manually.");
        setShowMap(true);
        return;
      }
      mapsNamespaceRef.current = loaded.maps;
      const res = await searchPlaceOrGeocode(loaded.maps, trimmed);
      if (!res.ok || res.results.length === 0) {
        setError(
          res.error ||
            "No matching address found. Try pasting a Google Maps URL or dropping a pin on the map."
        );
        setShowMap(true);
        return;
      }
      setResults(res.results);
      onChange(res.results[0].lat.toFixed(6), res.results[0].lng.toFixed(6));
      onLocationNameSelect?.(res.results[0].displayName);
      if (onLocationDetails) {
        void reverseGeocodeCoords(loaded.maps, res.results[0].lat, res.results[0].lng).then(
          (details) => {
            onLocationDetails({
              address: details.formattedAddress ?? res.results[0].displayName,
              area: details.area,
            });
          }
        );
      }
      setShowMap(true);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-[#f8fafd] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#1f1f1f]">{label}</span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={mapReady === "fallback"}
            onClick={() => {
              if (mapReady !== "fallback") setShowMap((v) => !v);
            }}
            data-testid="toggle-map-picker"
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              showMap && mapReady !== "fallback"
                ? "bg-[#e8f0fe] text-[#0b57d0] ring-1 ring-[#0b57d0]"
                : "bg-[#e8f0fe] text-[#0b57d0] hover:bg-[#d3e3fd]"
            }`}
          >
            {showMap && mapReady !== "fallback" ? "Cancel Pin Mode" : "Drop Pin on Map"}
          </button>
          {hasCoords && (
            <>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${parsedLat},${parsedLng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#0b57d0] hover:bg-slate-100"
              >
                Preview in Google Maps
              </a>
              <button
                type="button"
                onClick={() => {
                  onChange("", "");
                  setQuery("");
                  setResults([]);
                  setError("");
                }}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#444746] hover:bg-slate-100"
              >
                Clear Pin
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          aria-label="Search address or paste Google Maps URL"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void searchAddress();
            }
          }}
          placeholder="Search address (e.g. KOI Kemang Jakarta) or paste Google Maps URL"
          className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
        />
        <button
          type="button"
          onClick={searchAddress}
          disabled={searching}
          data-testid="find-on-map-btn"
          className="rounded-full bg-[#0b57d0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-60"
        >
          {searching ? "Searching..." : "Find on Map"}
        </button>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {results.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {results.map((r, i) => (
            <button
              key={`${r.lat}-${r.lng}-${i}`}
              type="button"
              onClick={() => {
                onChange(r.lat.toFixed(6), r.lng.toFixed(6));
                onLocationNameSelect?.(r.displayName);
                if (onLocationDetails && mapsNamespaceRef.current) {
                  void reverseGeocodeCoords(mapsNamespaceRef.current, r.lat, r.lng).then(
                    (details) => {
                      onLocationDetails({
                        address: details.formattedAddress ?? r.displayName,
                        area: details.area,
                      });
                    }
                  );
                }
                setShowMap(true);
              }}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-left text-[11px] text-[#444746] hover:border-[#0b57d0] hover:text-[#0b57d0]"
            >
              {r.displayName.length > 55 ? `${r.displayName.slice(0, 55)}...` : r.displayName}
            </button>
          ))}
        </div>
      )}

      {showMap && (
        <div className="space-y-1">
          {mapReady !== "fallback" ? (
            <>
              <p className="text-[11px] text-[#444746]">
                {mapReady === "loading"
                  ? "Loading Google Maps..."
                  : "Click anywhere on the map to drop or move the pin and capture exact coordinates."}
              </p>
              <div
                ref={containerRef}
                data-testid="interactive-pin-map"
                className="h-56 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
              />
            </>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
              Interactive Google Map is unavailable (no Google Maps API key configured or key restricted). You can still paste a Google Maps URL above or enter Latitude and Longitude below.
            </div>
          )}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="text"
          aria-label="Latitude"
          value={lat}
          onChange={(e) => onChange(e.target.value, lng)}
          placeholder="Latitude (e.g. -6.2654)"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
        />
        <input
          type="text"
          aria-label="Longitude"
          value={lng}
          onChange={(e) => onChange(lat, e.target.value)}
          placeholder="Longitude (e.g. 106.8147)"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
        />
      </div>
    </div>
  );
}
