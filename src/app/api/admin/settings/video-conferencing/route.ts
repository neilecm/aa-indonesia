import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { getSiteSettingWithSource, maskApiKey, setSiteSetting } from "@/lib/settings";
import { testTeamsCredentials } from "@/lib/teams";
import { testZoomCredentials } from "@/lib/zoom-server";

const ZOOM_KEYS = ["ZOOM_ACCOUNT_ID", "ZOOM_CLIENT_ID", "ZOOM_CLIENT_SECRET"] as const;
const TEAMS_KEYS = [
  "TEAMS_TENANT_ID",
  "TEAMS_CLIENT_ID",
  "TEAMS_CLIENT_SECRET",
  "TEAMS_ORGANIZER_USER_ID",
] as const;

async function getGroupStatus(keys: readonly string[]) {
  const entries = await Promise.all(
    keys.map(async (k) => {
      const { value, source } = await getSiteSettingWithSource(k);
      return [k, { configured: Boolean(value), masked: maskApiKey(value), source }] as const;
    })
  );
  const configured = entries.every(([, v]) => v.configured);
  const hasDb = entries.some(([, v]) => v.source === "database");
  return {
    configured,
    source: hasDb ? "database" : configured ? "env" : "none",
    fields: Object.fromEntries(entries),
  };
}

export async function GET() {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [zoom, teams] = await Promise.all([
    getGroupStatus(ZOOM_KEYS),
    getGroupStatus(TEAMS_KEYS),
  ]);

  return NextResponse.json({ zoom, teams });
}

export async function PUT(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    provider?: "zoom" | "teams";
    values?: Record<string, string>;
  };

  if (body.provider === "zoom") {
    const { ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET } = body.values ?? {};
    if (!ZOOM_ACCOUNT_ID?.trim() || !ZOOM_CLIENT_ID?.trim() || !ZOOM_CLIENT_SECRET?.trim()) {
      return NextResponse.json(
        { error: "All 3 Zoom fields (Account ID, Client ID, Client Secret) are required." },
        { status: 400 }
      );
    }
    await Promise.all([
      setSiteSetting("ZOOM_ACCOUNT_ID", ZOOM_ACCOUNT_ID.trim()),
      setSiteSetting("ZOOM_CLIENT_ID", ZOOM_CLIENT_ID.trim()),
      setSiteSetting("ZOOM_CLIENT_SECRET", ZOOM_CLIENT_SECRET.trim()),
    ]);
    return NextResponse.json({ ok: true, zoom: await getGroupStatus(ZOOM_KEYS) });
  }

  if (body.provider === "teams") {
    const { TEAMS_TENANT_ID, TEAMS_CLIENT_ID, TEAMS_CLIENT_SECRET, TEAMS_ORGANIZER_USER_ID } =
      body.values ?? {};
    if (
      !TEAMS_TENANT_ID?.trim() ||
      !TEAMS_CLIENT_ID?.trim() ||
      !TEAMS_CLIENT_SECRET?.trim() ||
      !TEAMS_ORGANIZER_USER_ID?.trim()
    ) {
      return NextResponse.json(
        { error: "All 4 Microsoft Teams fields (Tenant ID, Client ID, Client Secret, Organizer User ID) are required." },
        { status: 400 }
      );
    }
    await Promise.all([
      setSiteSetting("TEAMS_TENANT_ID", TEAMS_TENANT_ID.trim()),
      setSiteSetting("TEAMS_CLIENT_ID", TEAMS_CLIENT_ID.trim()),
      setSiteSetting("TEAMS_CLIENT_SECRET", TEAMS_CLIENT_SECRET.trim()),
      setSiteSetting("TEAMS_ORGANIZER_USER_ID", TEAMS_ORGANIZER_USER_ID.trim()),
    ]);
    return NextResponse.json({ ok: true, teams: await getGroupStatus(TEAMS_KEYS) });
  }

  return NextResponse.json({ error: "Invalid provider." }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const provider = new URL(req.url).searchParams.get("provider");
  if (provider === "zoom") {
    await Promise.all(ZOOM_KEYS.map((k) => setSiteSetting(k, null)));
    return NextResponse.json({ ok: true, zoom: await getGroupStatus(ZOOM_KEYS) });
  }
  if (provider === "teams") {
    await Promise.all(TEAMS_KEYS.map((k) => setSiteSetting(k, null)));
    return NextResponse.json({ ok: true, teams: await getGroupStatus(TEAMS_KEYS) });
  }
  return NextResponse.json({ error: "Invalid provider." }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    provider?: "zoom" | "teams";
    values?: Record<string, string>;
  };

  if (body.provider === "zoom") {
    const res = await testZoomCredentials({
      accountId: body.values?.ZOOM_ACCOUNT_ID,
      clientId: body.values?.ZOOM_CLIENT_ID,
      clientSecret: body.values?.ZOOM_CLIENT_SECRET,
    });
    return NextResponse.json(res);
  }

  if (body.provider === "teams") {
    const res = await testTeamsCredentials({
      tenantId: body.values?.TEAMS_TENANT_ID,
      clientId: body.values?.TEAMS_CLIENT_ID,
      clientSecret: body.values?.TEAMS_CLIENT_SECRET,
    });
    return NextResponse.json(res);
  }

  return NextResponse.json({ ok: false, error: "Invalid provider." }, { status: 400 });
}
