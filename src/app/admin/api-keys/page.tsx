"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminHeader } from "@/components/AdminHeader";
import { loadGoogleMapsWithStatus, searchPlaceOrGeocode } from "@/lib/google-maps-loader";

interface GoogleMapsConfigState {
  configured: boolean;
  maskedKey: string;
  source: "database" | "env" | "none";
  updatedAt: string | null;
}

interface VideoProviderStatus {
  configured: boolean;
  source: "database" | "env" | "none";
  fields: Record<string, { configured: boolean; masked: string; source: string }>;
}

export default function AdminApiKeysPage() {
  const router = useRouter();
  const [mapsConfig, setMapsConfig] = useState<GoogleMapsConfigState>({
    configured: false,
    maskedKey: "",
    source: "none",
    updatedAt: null,
  });
  const [mapsDraft, setMapsDraft] = useState("");
  const [showMapsKey, setShowMapsKey] = useState(false);
  const [confirmRemoveKey, setConfirmRemoveKey] = useState(false);
  const [settingMsg, setSettingMsg] = useState("");
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    text: string;
    lat?: number;
    lng?: number;
  } | null>(null);

  const [zoomStatus, setZoomStatus] = useState<VideoProviderStatus>({ configured: false, source: "none", fields: {} });
  const [teamsStatus, setTeamsStatus] = useState<VideoProviderStatus>({ configured: false, source: "none", fields: {} });
  const [zoomDraft, setZoomDraft] = useState({ ZOOM_ACCOUNT_ID: "", ZOOM_CLIENT_ID: "", ZOOM_CLIENT_SECRET: "" });
  const [teamsDraft, setTeamsDraft] = useState({
    TEAMS_TENANT_ID: "",
    TEAMS_CLIENT_ID: "",
    TEAMS_CLIENT_SECRET: "",
    TEAMS_ORGANIZER_USER_ID: "",
  });
  const [vcMsg, setVcMsg] = useState<Record<string, string>>({});

  const [smtpStatus, setSmtpStatus] = useState<VideoProviderStatus>({ configured: false, source: "none", fields: {} });
  const [resendStatus, setResendStatus] = useState<VideoProviderStatus>({ configured: false, source: "none", fields: {} });
  const [smtpDraft, setSmtpDraft] = useState({
    SMTP_HOST: "",
    SMTP_PORT: "587",
    SMTP_USER: "",
    SMTP_PASS: "",
    SMTP_FROM: "",
  });
  const [resendDraft, setResendDraft] = useState({ RESEND_API_KEY: "", EMAIL_FROM: "" });
  const [testEmailTo, setTestEmailTo] = useState("");
  const [emailMsg, setEmailMsg] = useState("");

  async function loadConfig() {
    const [res, vcRes, emailRes] = await Promise.all([
      fetch("/api/admin/settings/google-maps"),
      fetch("/api/admin/settings/video-conferencing"),
      fetch("/api/admin/settings/email"),
    ]);
    if (res.status === 401 || res.status === 403) {
      router.push("/community");
      return;
    }
    if (res.ok) {
      setMapsConfig((await res.json()) as GoogleMapsConfigState);
    }
    if (vcRes.ok) {
      const vc = (await vcRes.json()) as { zoom: VideoProviderStatus; teams: VideoProviderStatus };
      setZoomStatus(vc.zoom);
      setTeamsStatus(vc.teams);
    }
    if (emailRes.ok) {
      const em = (await emailRes.json()) as { smtp: VideoProviderStatus; resend: VideoProviderStatus };
      setSmtpStatus(em.smtp);
      setResendStatus(em.resend);
    }
  }

  async function saveEmailProvider(provider: "smtp" | "resend") {
    setEmailMsg("");
    const values = provider === "smtp" ? smtpDraft : resendDraft;
    const res = await fetch("/api/admin/settings/email", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, values }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      setEmailMsg(d.error || "Could not save email credentials.");
      return;
    }
    if (provider === "smtp") {
      setSmtpDraft({ SMTP_HOST: "", SMTP_PORT: "587", SMTP_USER: "", SMTP_PASS: "", SMTP_FROM: "" });
    } else {
      setResendDraft({ RESEND_API_KEY: "", EMAIL_FROM: "" });
    }
    setEmailMsg("Email credentials encrypted and saved.");
    await loadConfig();
  }

  async function testEmailDelivery() {
    if (!testEmailTo.trim() || !testEmailTo.includes("@")) {
      setEmailMsg("Please enter a real recipient email address (e.g. neilcardosodemiranda@gmail.com).");
      return;
    }
    setEmailMsg("Sending test email...");
    const res = await fetch("/api/admin/settings/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: testEmailTo.trim() }),
    });
    const d = (await res.json()) as {
      ok?: boolean;
      error?: string;
      sentTo?: string;
      provider?: string;
      response?: string;
      messageId?: string;
    };
    setEmailMsg(
      d.ok
        ? `Test email sent to ${d.sentTo} via ${d.provider}${d.response ? ` (${d.response})` : ""}`
        : d.error || "Test email failed."
    );
  }

  async function clearEmailProvider(provider: "smtp" | "resend") {
    setEmailMsg("");
    const res = await fetch(`/api/admin/settings/email?provider=${provider}`, { method: "DELETE" });
    if (res.ok) {
      setEmailMsg(`${provider.toUpperCase()} credentials removed.`);
      await loadConfig();
    }
  }

  async function saveVideoProvider(provider: "zoom" | "teams") {
    setVcMsg((p) => ({ ...p, [provider]: "" }));
    const values = provider === "zoom" ? zoomDraft : teamsDraft;
    const res = await fetch("/api/admin/settings/video-conferencing", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, values }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      setVcMsg((p) => ({ ...p, [provider]: d.error || "Could not save credentials." }));
      return;
    }
    if (provider === "zoom") setZoomDraft({ ZOOM_ACCOUNT_ID: "", ZOOM_CLIENT_ID: "", ZOOM_CLIENT_SECRET: "" });
    else setTeamsDraft({ TEAMS_TENANT_ID: "", TEAMS_CLIENT_ID: "", TEAMS_CLIENT_SECRET: "", TEAMS_ORGANIZER_USER_ID: "" });
    setVcMsg((p) => ({ ...p, [provider]: "Credentials encrypted and saved." }));
    await loadConfig();
  }

  async function testVideoProvider(provider: "zoom" | "teams") {
    setVcMsg((p) => ({ ...p, [provider]: "Testing connection..." }));
    const values = provider === "zoom" ? zoomDraft : teamsDraft;
    const res = await fetch("/api/admin/settings/video-conferencing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, values }),
    });
    const d = (await res.json()) as { ok?: boolean; error?: string };
    setVcMsg((p) => ({
      ...p,
      [provider]: d.ok ? "Connection successful! OAuth token verified." : d.error || "Connection test failed.",
    }));
  }

  async function clearVideoProvider(provider: "zoom" | "teams") {
    await fetch(`/api/admin/settings/video-conferencing?provider=${provider}`, { method: "DELETE" });
    setVcMsg((p) => ({ ...p, [provider]: "Credentials removed from database." }));
    await loadConfig();
  }

  useEffect(() => {
    loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveGoogleMapsKey() {
    setSettingMsg("");
    setTestResult(null);
    setConfirmRemoveKey(false);
    const res = await fetch("/api/admin/settings/google-maps", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: mapsDraft }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      setSettingMsg(d.error || "Could not save Google Maps API key.");
      return;
    }
    setMapsDraft("");
    setSettingMsg("Google Maps API key encrypted and saved.");
    await loadConfig();
  }

  async function removeGoogleMapsKey() {
    setSettingMsg("");
    setTestResult(null);
    const res = await fetch("/api/admin/settings/google-maps", { method: "DELETE" });
    if (!res.ok) {
      setSettingMsg("Could not remove Google Maps API key.");
      return;
    }
    setConfirmRemoveKey(false);
    setSettingMsg("Google Maps API key removed from database.");
    await loadConfig();
  }

  async function testGoogleMapsKey() {
    setTestResult({ ok: true, text: 'Testing Google Maps JS SDK for "KOI Kemang, Jakarta"...' });
    const loaded = await loadGoogleMapsWithStatus(mapsDraft.trim() || undefined);
    if (loaded.status === "unconfigured") {
      setTestResult({
        ok: false,
        text: "No Google Maps API key is configured. Paste a key and click Save Key first.",
      });
      return;
    }
    if (loaded.status === "error" || !loaded.maps) {
      setTestResult({
        ok: false,
        text: loaded.error || "Failed to load Google Maps JS SDK.",
      });
      return;
    }

    const res = await searchPlaceOrGeocode(loaded.maps, "KOI Kemang, Jakarta");
    const first = res.results[0];
    if (res.ok && first) {
      setTestResult({
        ok: true,
        text: `Resolved: ${first.displayName} (${first.lat.toFixed(6)}, ${first.lng.toFixed(6)})`,
        lat: first.lat,
        lng: first.lng,
      });
    } else {
      setTestResult({
        ok: false,
        text: res.error || "No matching address returned. Check Places API (New) and Geocoding API.",
      });
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <AdminHeader role="ADMIN" />
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#1f1f1f]">
            API Keys &amp; Integrations
          </h1>
          <p className="text-xs text-[#444746]">
            Manage third-party service keys securely. All keys are encrypted at rest in the database.
          </p>
        </div>

        {/* Google Maps API Key */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" data-testid="admin-api-keys">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Google Maps Platform
              </h2>
              <p className="text-xs text-slate-500">
                Source:{" "}
                <strong>
                  {mapsConfig.source === "database"
                    ? "Saved in Admin Database"
                    : mapsConfig.source === "env"
                    ? "Environment Variable"
                    : "None"}
                </strong>
                {mapsConfig.updatedAt
                  ? ` • Last updated ${new Date(mapsConfig.updatedAt).toLocaleString()}`
                  : ""}
              </p>
            </div>
            <span
              data-testid="maps-status-badge"
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                mapsConfig.configured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {mapsConfig.configured
                ? `Active (Google Maps) • ${mapsConfig.maskedKey}`
                : "Not Configured (Fallback Mode)"}
            </span>
          </div>

          {settingMsg && (
            <p className="mt-3 rounded-xl bg-[#f0f4f9] px-3 py-2 text-xs font-medium text-[#1f1f1f]" data-testid="api-key-msg">
              {settingMsg}
            </p>
          )}
          {testResult && (
            <div
              data-testid="api-key-test-result"
              className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                testResult.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"
              }`}
            >
              <span>{testResult.text}</span>
              {testResult.ok && testResult.lat != null && testResult.lng != null && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${testResult.lat},${testResult.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-white px-3 py-1 font-semibold text-[#0b57d0] hover:underline"
                >
                  Open in Google Maps
                </a>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type={showMapsKey ? "text" : "password"}
              aria-label="Google Maps API Key"
              value={mapsDraft}
              onChange={(e) => setMapsDraft(e.target.value)}
              placeholder={mapsConfig.configured ? "Paste a new Google Maps API key to replace" : "AIzaSy..."}
              className="min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => setShowMapsKey((v) => !v)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {showMapsKey ? "Hide" : "Show"}
            </button>
            <button
              type="button"
              onClick={saveGoogleMapsKey}
              disabled={!mapsDraft.trim()}
              data-testid="save-GOOGLE_MAPS_API_KEY"
              className="rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
            >
              Save Key
            </button>
            <button
              type="button"
              onClick={testGoogleMapsKey}
              data-testid="test-google-maps-key"
              className="rounded-xl bg-[#e8f0fe] px-4 py-2 text-xs font-semibold text-[#0b57d0] hover:bg-[#d3e3fd]"
            >
              Test Key
            </button>
            {mapsConfig.source === "database" && !confirmRemoveKey && (
              <button
                type="button"
                onClick={() => setConfirmRemoveKey(true)}
                data-testid="clear-GOOGLE_MAPS_API_KEY"
                className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                Remove Key
              </button>
            )}
            {confirmRemoveKey && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={removeGoogleMapsKey}
                  data-testid="confirm-clear-GOOGLE_MAPS_API_KEY"
                  className="rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Confirm Remove
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemoveKey(false)}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700">
            <summary className="cursor-pointer font-semibold text-slate-900">
              Setup &amp; Key Replacement Guide (For Future Admins — No Coding Needed)
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Open Google Cloud Console and select/create the A.A. project with Billing linked.</li>
              <li>
                Enable these 3 APIs: <strong>Maps JavaScript API</strong>, <strong>Geocoding API</strong>, and{" "}
                <strong>Places API (New)</strong>.
              </li>
              <li>
                Go to <strong>Keys &amp; Credentials</strong> → <strong>Create credentials</strong> →{" "}
                <strong>API key</strong>.
              </li>
              <li>
                Under Application Restrictions → <strong>Websites</strong>, add{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">
                  https://aa.neilecm.com
                </code>{" "}
                and{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">
                  https://aa.neilecm.com/*
                </code>
                .
              </li>
              <li>
                Paste the key above, click <strong>Save Key</strong>, then click <strong>Test Key</strong>.
              </li>
            </ol>
          </details>
        </section>

        {/* Zoom (Server-to-Server OAuth) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" data-testid="admin-zoom-keys">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Zoom (Server-to-Server OAuth)</h2>
              <p className="text-xs text-slate-500">
                Enables <strong>Auto Zoom</strong> on Manage Meetings to generate Zoom links automatically under Paul&apos;s or the group&apos;s paid Zoom account.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                zoomStatus.configured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {zoomStatus.configured ? `Active (${zoomStatus.source === "database" ? "Admin DB" : ".env"})` : "Not Configured"}
            </span>
          </div>
          {vcMsg.zoom && (
            <p className="mt-3 rounded-xl bg-[#f0f4f9] px-3 py-2 text-xs font-medium text-[#1f1f1f]">{vcMsg.zoom}</p>
          )}
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              placeholder={zoomStatus.fields.ZOOM_ACCOUNT_ID?.masked || "Zoom Account ID"}
              value={zoomDraft.ZOOM_ACCOUNT_ID}
              onChange={(e) => setZoomDraft((p) => ({ ...p, ZOOM_ACCOUNT_ID: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder={zoomStatus.fields.ZOOM_CLIENT_ID?.masked || "Zoom Client ID"}
              value={zoomDraft.ZOOM_CLIENT_ID}
              onChange={(e) => setZoomDraft((p) => ({ ...p, ZOOM_CLIENT_ID: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="password"
              placeholder={zoomStatus.fields.ZOOM_CLIENT_SECRET?.masked || "Zoom Client Secret"}
              value={zoomDraft.ZOOM_CLIENT_SECRET}
              onChange={(e) => setZoomDraft((p) => ({ ...p, ZOOM_CLIENT_SECRET: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => saveVideoProvider("zoom")}
              className="rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
            >
              Save Zoom Keys
            </button>
            <button
              type="button"
              onClick={() => testVideoProvider("zoom")}
              className="rounded-xl bg-[#e8f0fe] px-4 py-2 text-xs font-semibold text-[#0b57d0] hover:bg-[#d3e3fd]"
            >
              Test Zoom Connection
            </button>
            {zoomStatus.source === "database" && (
              <button
                type="button"
                onClick={() => clearVideoProvider("zoom")}
                className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                Remove
              </button>
            )}
          </div>
        </section>

        {/* Microsoft Teams (Graph API) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" data-testid="admin-teams-keys">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Microsoft Teams (Graph API)</h2>
              <p className="text-xs text-slate-500">
                Enables <strong>Auto Teams</strong> on Manage Meetings if the organization switches to Microsoft Teams.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                teamsStatus.configured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {teamsStatus.configured ? `Active (${teamsStatus.source === "database" ? "Admin DB" : ".env"})` : "Not Configured"}
            </span>
          </div>
          {vcMsg.teams && (
            <p className="mt-3 rounded-xl bg-[#f0f4f9] px-3 py-2 text-xs font-medium text-[#1f1f1f]">{vcMsg.teams}</p>
          )}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              placeholder={teamsStatus.fields.TEAMS_TENANT_ID?.masked || "Microsoft Tenant ID"}
              value={teamsDraft.TEAMS_TENANT_ID}
              onChange={(e) => setTeamsDraft((p) => ({ ...p, TEAMS_TENANT_ID: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder={teamsStatus.fields.TEAMS_CLIENT_ID?.masked || "App Client ID"}
              value={teamsDraft.TEAMS_CLIENT_ID}
              onChange={(e) => setTeamsDraft((p) => ({ ...p, TEAMS_CLIENT_ID: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="password"
              placeholder={teamsStatus.fields.TEAMS_CLIENT_SECRET?.masked || "App Client Secret"}
              value={teamsDraft.TEAMS_CLIENT_SECRET}
              onChange={(e) => setTeamsDraft((p) => ({ ...p, TEAMS_CLIENT_SECRET: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder={teamsStatus.fields.TEAMS_ORGANIZER_USER_ID?.masked || "Organizer User ID or Email"}
              value={teamsDraft.TEAMS_ORGANIZER_USER_ID}
              onChange={(e) => setTeamsDraft((p) => ({ ...p, TEAMS_ORGANIZER_USER_ID: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => saveVideoProvider("teams")}
              className="rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
            >
              Save Teams Keys
            </button>
            <button
              type="button"
              onClick={() => testVideoProvider("teams")}
              className="rounded-xl bg-[#e8f0fe] px-4 py-2 text-xs font-semibold text-[#0b57d0] hover:bg-[#d3e3fd]"
            >
              Test Teams Connection
            </button>
            {teamsStatus.source === "database" && (
              <button
                type="button"
                onClick={() => clearVideoProvider("teams")}
                className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                Remove
              </button>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Email Delivery (Password Recovery)
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Configure <strong>SMTP</strong> (e.g. Gmail App Password) or{" "}
                <strong>Resend API</strong> so members can receive password reset emails.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                smtpStatus.configured || resendStatus.configured
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {resendStatus.configured
                ? `Resend Active (${resendStatus.source})`
                : smtpStatus.configured
                  ? `SMTP Active (${smtpStatus.source})`
                  : "Not Configured"}
            </span>
          </div>

          {emailMsg && (
            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
              {emailMsg}
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder={smtpStatus.fields.SMTP_HOST?.masked || "SMTP Host (e.g. smtp.gmail.com)"}
              value={smtpDraft.SMTP_HOST}
              onChange={(e) => setSmtpDraft((p) => ({ ...p, SMTP_HOST: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder={smtpStatus.fields.SMTP_PORT?.masked || "SMTP Port (587 or 465)"}
              value={smtpDraft.SMTP_PORT}
              onChange={(e) => setSmtpDraft((p) => ({ ...p, SMTP_PORT: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder={smtpStatus.fields.SMTP_USER?.masked || "SMTP Username / Email"}
              value={smtpDraft.SMTP_USER}
              onChange={(e) => setSmtpDraft((p) => ({ ...p, SMTP_USER: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="password"
              placeholder={smtpStatus.fields.SMTP_PASS?.masked || "SMTP Password / App Password"}
              value={smtpDraft.SMTP_PASS}
              onChange={(e) => setSmtpDraft((p) => ({ ...p, SMTP_PASS: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder={smtpStatus.fields.SMTP_FROM?.masked || "From (optional, e.g. A.A. Indonesia <noreply@...>)"}
              value={smtpDraft.SMTP_FROM}
              onChange={(e) => setSmtpDraft((p) => ({ ...p, SMTP_FROM: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-2"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => saveEmailProvider("smtp")}
              className="rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
            >
              Save SMTP Settings
            </button>
            {smtpStatus.source === "database" && (
              <button
                type="button"
                onClick={() => clearEmailProvider("smtp")}
                className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                Remove SMTP
              </button>
            )}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-800">Or use Resend API</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <input
                type="password"
                placeholder={resendStatus.fields.RESEND_API_KEY?.masked || "Resend API Key (re_...)"}
                value={resendDraft.RESEND_API_KEY}
                onChange={(e) => setResendDraft((p) => ({ ...p, RESEND_API_KEY: e.target.value }))}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder={resendStatus.fields.EMAIL_FROM?.masked || "From Email (e.g. A.A. Indonesia <noreply@aa.neilecm.com>)"}
                value={resendDraft.EMAIL_FROM}
                onChange={(e) => setResendDraft((p) => ({ ...p, EMAIL_FROM: e.target.value }))}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => saveEmailProvider("resend")}
                className="rounded-xl bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0842a0]"
              >
                Save Resend Key
              </button>
              {resendStatus.source === "database" && (
                <button
                  type="button"
                  onClick={() => clearEmailProvider("resend")}
                  className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Remove Resend
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <input
              type="email"
              placeholder="Enter real recipient email (e.g. neilcardosodemiranda@gmail.com)"
              value={testEmailTo}
              onChange={(e) => setTestEmailTo(e.target.value)}
              className="min-w-[240px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => void testEmailDelivery()}
              className="rounded-xl bg-[#e8f0fe] px-4 py-2 text-xs font-semibold text-[#0b57d0] hover:bg-[#d3e3fd]"
            >
              Send Test Email
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
