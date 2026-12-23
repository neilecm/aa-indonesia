import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { error: "Geocoding is handled client-side via the Google Maps JavaScript SDK." },
    { status: 410 }
  );
}
