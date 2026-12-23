import { getSiteSetting } from "@/lib/settings";

async function getTeamsCreds() {
  const [tenantId, clientId, clientSecret, organizerId] = await Promise.all([
    getSiteSetting("TEAMS_TENANT_ID"),
    getSiteSetting("TEAMS_CLIENT_ID"),
    getSiteSetting("TEAMS_CLIENT_SECRET"),
    getSiteSetting("TEAMS_ORGANIZER_USER_ID"),
  ]);
  return { tenantId, clientId, clientSecret, organizerId };
}

export async function isTeamsApiConfigured(): Promise<boolean> {
  const { tenantId, clientId, clientSecret, organizerId } = await getTeamsCreds();
  return Boolean(tenantId && clientId && clientSecret && organizerId);
}

async function fetchTeamsAccessToken(
  tenantId: string,
  clientId: string,
  clientSecret: string
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const tokenRes = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
    }
  );
  if (!tokenRes.ok) {
    return { ok: false, error: `Microsoft Entra OAuth failed (${tokenRes.status})` };
  }
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return { ok: false, error: "Microsoft OAuth response missing access_token" };
  }
  return { ok: true, token: tokenData.access_token };
}

export async function testTeamsCredentials(overrides?: {
  tenantId?: string;
  clientId?: string;
  clientSecret?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const stored = await getTeamsCreds();
  const tenantId = overrides?.tenantId?.trim() || stored.tenantId;
  const clientId = overrides?.clientId?.trim() || stored.clientId;
  const clientSecret = overrides?.clientSecret?.trim() || stored.clientSecret;
  if (!tenantId || !clientId || !clientSecret) {
    return { ok: false, error: "Tenant ID, Client ID, and Client Secret are required." };
  }
  try {
    const res = await fetchTeamsAccessToken(tenantId, clientId, clientSecret);
    return res.ok ? { ok: true } : { ok: false, error: res.error };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to reach Microsoft Graph" };
  }
}

export async function createTeamsMeetingViaApi(params: {
  topic: string;
  startTimeIso?: string;
  durationMinutes?: number;
}): Promise<{ ok: true; joinUrl: string; meetingId: string; passcode: string } | { ok: false; error: string }> {
  const { tenantId, clientId, clientSecret, organizerId } = await getTeamsCreds();
  if (!tenantId || !clientId || !clientSecret || !organizerId) {
    return {
      ok: false,
      error: "Microsoft Teams credentials are not configured in /admin/api-keys.",
    };
  }

  try {
    const auth = await fetchTeamsAccessToken(tenantId, clientId, clientSecret);
    if (!auth.ok) return auth;

    const start = params.startTimeIso ? new Date(params.startTimeIso) : new Date(Date.now() + 3600_000);
    const end = new Date(start.getTime() + (params.durationMinutes ?? 60) * 60_000);

    const createRes = await fetch(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(organizerId)}/onlineMeetings`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: params.topic,
          startDateTime: start.toISOString(),
          endDateTime: end.toISOString(),
        }),
      }
    );

    if (!createRes.ok) {
      return { ok: false, error: `Microsoft Teams create meeting failed (${createRes.status})` };
    }

    const created = (await createRes.json()) as {
      joinWebUrl?: string;
      id?: string;
    };
    if (!created.joinWebUrl) {
      return { ok: false, error: "Microsoft Teams response missing joinWebUrl" };
    }

    return {
      ok: true,
      joinUrl: created.joinWebUrl,
      meetingId: created.id ?? "",
      passcode: "",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reach Microsoft Graph API",
    };
  }
}
