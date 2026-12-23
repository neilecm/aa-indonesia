import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { getSiteSetting } from "@/lib/settings";

function formatGoogleError(status: string, rawMessage?: string): string {
  const msg = rawMessage || status;
  if (status === "REQUEST_DENIED") {
    if (/billing/i.test(msg)) {
      return "REQUEST_DENIED: Billing is not enabled on your Google Cloud project.";
    }
    if (/referer|referrer/i.test(msg)) {
      return "REQUEST_DENIED: HTTP referrer restriction blocked this server request. Allow https://aa.neilecm.com/* or remove server IP restrictions for Geocoding/Places.";
    }
    if (/not authorized|api.*not.*enabled|legacy/i.test(msg)) {
      return "REQUEST_DENIED: Places API or Geocoding API is not enabled for this key in Google Cloud Console.";
    }
    return `REQUEST_DENIED: ${msg}`;
  }
  if (status === "OVER_QUERY_LIMIT") {
    return "OVER_QUERY_LIMIT: Google Maps quota exceeded or billing not enabled.";
  }
  if (status === "INVALID_REQUEST") {
    return "INVALID_REQUEST: Invalid test query.";
  }
  return msg;
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { apiKey?: string } = {};
  try {
    body = (await req.json()) as { apiKey?: string };
  } catch {
    // empty body is fine; fall back to stored key
  }

  const keyToTest = body.apiKey?.trim() || (await getSiteSetting("GOOGLE_MAPS_API_KEY"));
  if (!keyToTest) {
    return NextResponse.json({
      ok: false,
      address: null,
      lat: null,
      lng: null,
      error: "No Google Maps API key is configured. Paste a key and click Save Key first.",
    });
  }

  const query = "KOI Kemang, Jakarta";
  const referer = process.env.NEXT_PUBLIC_SITE_URL || "https://aa.neilecm.com/";

  try {
    const placesUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${encodeURIComponent(keyToTest)}`;
    const placesRes = await fetch(placesUrl, {
      headers: { Referer: referer },
      signal: AbortSignal.timeout(6000),
    });
    const placesData = (await placesRes.json()) as {
      status: string;
      error_message?: string;
      results?: { name?: string; formatted_address?: string; geometry?: { location?: { lat: number; lng: number } } }[];
    };

    if (placesData.status === "OK" && placesData.results?.[0]?.geometry?.location) {
      const first = placesData.results[0];
      const address =
        first.name && first.formatted_address && !first.formatted_address.startsWith(first.name)
          ? `${first.name}, ${first.formatted_address}`
          : first.formatted_address || first.name || query;
      return NextResponse.json({
        ok: true,
        address,
        lat: first.geometry!.location!.lat,
        lng: first.geometry!.location!.lng,
        error: null,
      });
    }

    const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${encodeURIComponent(keyToTest)}`;
    const geoRes = await fetch(geocodeUrl, {
      headers: { Referer: referer },
      signal: AbortSignal.timeout(6000),
    });
    const geoData = (await geoRes.json()) as {
      status: string;
      error_message?: string;
      results?: { formatted_address: string; geometry?: { location?: { lat: number; lng: number } } }[];
    };

    if (geoData.status === "OK" && geoData.results?.[0]?.geometry?.location) {
      const first = geoData.results[0];
      return NextResponse.json({
        ok: true,
        address: first.formatted_address,
        lat: first.geometry!.location!.lat,
        lng: first.geometry!.location!.lng,
        error: null,
      });
    }

    const errStatus = geoData.status !== "ZERO_RESULTS" ? geoData.status : placesData.status;
    const errMsg = geoData.error_message || placesData.error_message;
    return NextResponse.json({
      ok: false,
      address: null,
      lat: null,
      lng: null,
      error: formatGoogleError(errStatus, errMsg),
    });
  } catch {
    return NextResponse.json({
      ok: false,
      address: null,
      lat: null,
      lng: null,
      error: "Network error while contacting Google Maps API.",
    });
  }
}
