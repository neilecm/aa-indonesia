export interface GoogleLatLng {
  lat: () => number;
  lng: () => number;
}

export interface GoogleMapMouseEvent {
  latLng?: GoogleLatLng | null;
}

export interface GoogleMarkerInstance {
  setMap: (map: GoogleMapInstance | null) => void;
  setPosition: (pos: { lat: number; lng: number } | GoogleLatLng) => void;
  addListener: (event: string, handler: () => void) => void;
}

export interface GoogleMapInstance {
  setCenter: (pos: { lat: number; lng: number }) => void;
  setZoom: (zoom: number) => void;
  fitBounds: (bounds: GoogleLatLngBoundsInstance, padding?: number) => void;
  addListener: (event: string, handler: (e: GoogleMapMouseEvent) => void) => void;
}

export interface GoogleLatLngBoundsInstance {
  extend: (pos: { lat: number; lng: number }) => void;
}

export interface GoogleInfoWindowInstance {
  setContent: (html: string) => void;
  open: (opts: { anchor: GoogleMarkerInstance; map: GoogleMapInstance }) => void;
}

export interface GoogleAddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

export interface GoogleGeocoderResult {
  formatted_address?: string;
  address_components?: GoogleAddressComponent[];
  geometry?: { location?: GoogleLatLng };
}

export interface GooglePlaceResult {
  displayName?: string;
  formattedAddress?: string;
  location?: GoogleLatLng;
}

export interface GoogleMapsNamespace {
  Map: new (
    el: HTMLElement,
    opts: {
      center: { lat: number; lng: number };
      zoom: number;
      mapTypeControl?: boolean;
      streetViewControl?: boolean;
      fullscreenControl?: boolean;
    }
  ) => GoogleMapInstance;
  Marker: new (opts: {
    position: { lat: number; lng: number } | GoogleLatLng;
    map: GoogleMapInstance;
    title?: string;
    draggable?: boolean;
  }) => GoogleMarkerInstance;
  InfoWindow: new () => GoogleInfoWindowInstance;
  LatLngBounds: new () => GoogleLatLngBoundsInstance;
  Geocoder: new () => {
    geocode: (req: {
      address?: string;
      location?: { lat: number; lng: number };
    }) => Promise<{ results: GoogleGeocoderResult[] }>;
  };
  places?: {
    Place?: {
      searchByText: (req: {
        textQuery: string;
        fields: string[];
        maxResultCount?: number;
      }) => Promise<{ places: GooglePlaceResult[] }>;
    };
  };
}

declare global {
  interface Window {
    google?: { maps?: GoogleMapsNamespace };
    gm_authFailure?: () => void;
  }
}

export interface LoadedGoogleMaps {
  maps: GoogleMapsNamespace | null;
  status: "unconfigured" | "ready" | "error";
  error?: string;
}

let loadPromise: Promise<LoadedGoogleMaps> | null = null;
let loadedKey: string | null = null;

export async function loadGoogleMapsWithStatus(overrideKey?: string): Promise<LoadedGoogleMaps> {
  if (typeof window === "undefined") {
    return { maps: null, status: "unconfigured" };
  }

  try {
    let apiKey = overrideKey?.trim() || "";
    if (!apiKey) {
      const res = await fetch("/api/public/maps-config", { cache: "no-store" });
      if (!res.ok) return { maps: null, status: "error", error: "Could not load maps configuration." };
      const data = (await res.json()) as { enabled?: boolean; apiKey?: string | null };
      apiKey = data.apiKey?.trim() || "";
      if (!data.enabled || !apiKey) {
        return { maps: null, status: "unconfigured" };
      }
    }

    if (window.google?.maps && loadedKey === apiKey) {
      return { maps: window.google.maps, status: "ready" };
    }

    if (loadPromise && loadedKey === apiKey) {
      return loadPromise;
    }

    loadedKey = apiKey;
    loadPromise = new Promise((resolve) => {
      const existing = document.getElementById("aa-google-maps-sdk");
      if (existing) existing.remove();
      if (loadedKey !== apiKey) {
        delete window.google;
      }

      let authFailed = false;
      window.gm_authFailure = () => {
        authFailed = true;
        loadPromise = null;
        resolve({
          maps: null,
          status: "error",
          error:
            "Google Maps authentication failed (RefererNotAllowedMapError or InvalidKeyMapError). Check that https://aa.neilecm.com/* is allowed in Google Cloud Console.",
        });
      };

      const script = document.createElement("script");
      script.id = "aa-google-maps-sdk";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
        apiKey
      )}&v=weekly&libraries=places,marker,geocoding`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (authFailed) return;
        if (window.google?.maps) {
          resolve({ maps: window.google.maps, status: "ready" });
        } else {
          loadPromise = null;
          resolve({ maps: null, status: "error", error: "Google Maps SDK did not initialize." });
        }
      };
      script.onerror = () => {
        loadPromise = null;
        resolve({ maps: null, status: "error", error: "Failed to load Google Maps JavaScript SDK." });
      };
      document.head.appendChild(script);
    });

    return loadPromise;
  } catch {
    return { maps: null, status: "error", error: "Network error loading Google Maps." };
  }
}

export async function loadGoogleMaps(): Promise<GoogleMapsNamespace | null> {
  const res = await loadGoogleMapsWithStatus();
  return res.maps;
}

export interface ClientGeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
}

export async function searchPlaceOrGeocode(
  maps: GoogleMapsNamespace,
  query: string
): Promise<{ ok: boolean; results: ClientGeocodeResult[]; error?: string }> {
  try {
    if (maps.places?.Place?.searchByText) {
      try {
        const { places } = await maps.places.Place.searchByText({
          textQuery: query,
          fields: ["displayName", "formattedAddress", "location"],
          maxResultCount: 5,
        });
        const mapped = (places || [])
          .filter((p) => p.location)
          .map((p) => ({
            lat: p.location!.lat(),
            lng: p.location!.lng(),
            displayName:
              p.displayName && p.formattedAddress && !p.formattedAddress.startsWith(p.displayName)
                ? `${p.displayName}, ${p.formattedAddress}`
                : p.formattedAddress || p.displayName || query,
          }));
        if (mapped.length > 0) {
          return { ok: true, results: mapped };
        }
      } catch {
        // Fall through to Geocoder if Places API (New) isn't enabled or returns nothing
      }
    }

    const geocoder = new maps.Geocoder();
    const { results } = await geocoder.geocode({ address: query });
    const mapped = (results || [])
      .filter((r) => r.geometry?.location)
      .slice(0, 5)
      .map((r) => ({
        lat: r.geometry!.location!.lat(),
        lng: r.geometry!.location!.lng(),
        displayName: r.formatted_address || query,
      }));
    return { ok: mapped.length > 0, results: mapped };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/REQUEST_DENIED|ApiNotActivatedMapError|not authorized/i.test(msg)) {
      return {
        ok: false,
        results: [],
        error: "Enable Maps JavaScript API, Geocoding API, and Places API (New) in Google Cloud Console.",
      };
    }
    if (/RefererNotAllowedMapError/i.test(msg)) {
      return {
        ok: false,
        results: [],
        error: "Website restriction mismatch. In Google Cloud Console -> Keys & Credentials, ensure https://aa.neilecm.com/* is allowed.",
      };
    }
    if (/BillingNotEnabledMapError|billing/i.test(msg)) {
      return {
        ok: false,
        results: [],
        error: "Link a Billing Account to the Google Cloud project.",
      };
    }
    return { ok: false, results: [], error: msg || "Address lookup failed." };
  }
}

export function extractAreaFromAddressComponents(
  components?: GoogleAddressComponent[]
): string | null {
  if (!components || components.length === 0) return null;
  const preferredTypes = [
    "sublocality_level_2",
    "sublocality_level_1",
    "sublocality",
    "neighborhood",
    "locality",
    "administrative_area_level_2",
    "administrative_area_level_1",
  ];
  for (const type of preferredTypes) {
    const match = components.find((c) => c.types.includes(type));
    if (match?.long_name) {
      return match.long_name
        .replace(/^(Kecamatan|Kec\.|Kota|Kabupaten)\s+/i, "")
        .trim() || match.long_name;
    }
  }
  return null;
}

export async function reverseGeocodeCoords(
  maps: GoogleMapsNamespace,
  lat: number,
  lng: number
): Promise<{ formattedAddress: string | null; area: string | null }> {
  try {
    const geocoder = new maps.Geocoder();
    const { results } = await geocoder.geocode({ location: { lat, lng } });
    const first = results?.[0];
    if (!first) return { formattedAddress: null, area: null };
    return {
      formattedAddress: first.formatted_address ?? null,
      area: extractAreaFromAddressComponents(first.address_components),
    };
  } catch {
    return { formattedAddress: null, area: null };
  }
}
