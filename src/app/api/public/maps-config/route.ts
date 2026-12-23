import { NextResponse } from "next/server";
import { getSiteSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const apiKey = await getSiteSetting("GOOGLE_MAPS_API_KEY");
  const enabled = Boolean(apiKey);
  return NextResponse.json(
    {
      enabled,
      configured: enabled,
      apiKey: apiKey || null,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
