import { getSiteSetting } from "./settings";

async function getZoomCreds() {
  const [accountId, clientId, clientSecret] = await Promise.all([
    getSiteSetting("ZOOM_ACCOUNT_ID"),
    getSiteSetting("ZOOM_CLIENT_ID"),
    getSiteSetting("ZOOM_CLIENT_SECRET"),
  ]);
  return { accountId, clientId, clientSecret };
}

export async function isZoomApiConfigured(): Promise<boolean> {
  const { accountId, clientId, clientSecret } = await getZoomCreds();
  return Boolean(accountId && clientId && clientSecret);
}

export async function testZoomCredentials(overrides?: {
  accountId?: string;
  clientId?: string;
  clientSecret?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const stored = await getZoomCreds();
  const accountId = overrides?.accountId?.trim() || stored.accountId;
  const clientId = overrides?.clientId?.trim() || stored.clientId;
  const clientSecret = overrides?.clientSecret?.trim() || stored.clientSecret;
  if (!accountId || !clientId || !clientSecret) {
    return { ok: false, error: "Account ID, Client ID, and Client Secret are required." };
  }
  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const tokenRes = await fetch(
      `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(
        accountId
      )}`,
      {
        method: "POST",
        headers: { Authorization: `Basic ${basic}` },
      }
    );
    if (!tokenRes.ok) {
      return {
        ok: false,
        error: `Zoom OAuth failed (${tokenRes.status}). Check your Account ID, Client ID, and Client Secret.`,
      };
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    return tokenData.access_token
      ? { ok: true }
      : { ok: false, error: "Zoom OAuth response missing access_token" };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to reach Zoom API" };
  }
}

export async function createZoomMeetingViaApi(params: {
  topic: string;
  startTimeIso?: string;
  durationMinutes?: number;
  timezone?: string;
}): Promise<
  | { ok: true; joinUrl: string; meetingId: string; passcode: string }
  | { ok: false; error: string }
> {
  const { accountId, clientId, clientSecret } = await getZoomCreds();
  if (!accountId || !clientId || !clientSecret) {
    return {
      ok: false,
      error:
        "Zoom Server-to-Server OAuth credentials are not configured in /admin/api-keys. Enter a Zoom URL manually instead.",
    };
  }

  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const tokenRes = await fetch(
      `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(
        accountId
      )}`,
      {
        method: "POST",
        headers: { Authorization: `Basic ${basic}` },
      }
    );

    if (!tokenRes.ok) {
      return { ok: false, error: `Zoom OAuth failed (${tokenRes.status})` };
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return { ok: false, error: "Zoom OAuth response missing access_token" };
    }

    const createRes = await fetch("https://api.zoom.us/v2/users/me/meetings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic: params.topic,
        type: 2,
        start_time: params.startTimeIso ?? new Date(Date.now() + 3600_000).toISOString(),
        duration: params.durationMinutes ?? 60,
        timezone: params.timezone ?? "Asia/Jakarta",
        settings: {
          waiting_room: true,
          join_before_host: false,
          mute_upon_entry: true,
        },
      }),
    });

    if (!createRes.ok) {
      return { ok: false, error: `Zoom create meeting failed (${createRes.status})` };
    }

    const created = (await createRes.json()) as {
      join_url: string;
      id: number | string;
      password?: string;
    };

    return {
      ok: true,
      joinUrl: created.join_url,
      meetingId: String(created.id),
      passcode: created.password ?? "",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reach Zoom API",
    };
  }
}
