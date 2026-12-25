"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MemberAvatar } from "@/components/MemberAvatar";
import { COUNTRY_OPTIONS, CountryFlag } from "@/components/CountryFlag";
import { LanguageSelector } from "@/components/LanguageSelector";
import { MapPinPicker } from "@/components/MapPinPicker";
import { Trash2, Upload } from "@/components/Icons";
import { useLanguage } from "@/components/LanguageProvider";

interface ProfileData {
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  whatsapp: string | null;
  contactEmail: string | null;
  homeGroup: string | null;
  sobrietyDate: string | null;
  languages: string | null;
  countryCode: string | null;
  locationArea: string | null;
  locationLat: number | null;
  locationLng: number | null;
  locationAddress: string | null;
  ghostMode: boolean;
  showWhatsapp: boolean;
  showEmail: boolean;
  showHomeGroup: boolean;
  showSobrietyDate: boolean;
  showLanguages: boolean;
  showCountry: boolean;
  showLocationArea: boolean;
  available12Step: boolean;
  availableToSponsor: boolean;
}

export default function PrivacySettingsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [form, setForm] = useState<ProfileData | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => {
        if (r.status === 401) {
          router.push("/community/login");
          return null;
        }
        return r.json();
      })
      .then((d: { user?: { profile?: ProfileData } } | null) => {
        if (d?.user?.profile) setForm(d.user.profile);
      });
  }, [router]);

  if (!form) {
    return <div className="p-6 text-sm text-slate-600">Loading your privacy settings...</div>;
  }

  async function onAvatarChange(file: File | null) {
    if (!file || !form) return;
    setAvatarError("");
    setUploadingAvatar(true);
    try {
      const { compressAndUploadMedia } = await import("@/lib/client-media-compress");
      const data = await compressAndUploadMedia(file, { maxDimension: 600 });
      if (data.kind !== "image") {
        setAvatarError("Please upload an image file (JPG, PNG, WebP).");
        return;
      }
      setForm({ ...form, avatarUrl: data.url });
      // Persist immediately so refreshing keeps the new profile picture
      await fetch("/api/community/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: data.url }),
      });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Please upload an image file.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function removeAvatar() {
    if (!form) return;
    setForm({ ...form, avatarUrl: null });
    await fetch("/api/community/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: null }),
    });
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const res = await fetch("/api/community/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        setSaveError("Could not save settings. Please try again.");
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
      router.refresh();
    } catch {
      setSaveError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200/80 bg-white p-6">
      <h1 className="text-xl font-semibold text-[#1f1f1f]">
        Customize Your Profile &amp; Anonymity
      </h1>
      <p className="mt-1 text-xs text-[#444746]">
        Everything starts <strong>100% hidden by default</strong>. Only turn on what you feel
        comfortable sharing with other approved A.A. Indonesia members.
      </p>

      <form onSubmit={onSubmit} className="mt-5 space-y-5">
        {/* Profile Picture Upload */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f0f4f9] p-4">
          <div className="flex items-center gap-3">
            <MemberAvatar
              displayName={form.displayName}
              avatarUrl={form.avatarUrl}
              size="lg"
            />
            <div>
              <div className="text-sm font-semibold text-[#1f1f1f]">Profile Picture</div>
              <p className="text-xs text-[#444746]">
                Auto-compressed & EXIF stripped. Optional—keep initials if you prefer.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0b57d0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0842a0]">
              <Upload strokeWidth={1.75} className="h-3.5 w-3.5" />
              <span>{uploadingAvatar ? "Uploading..." : "Upload Picture"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onAvatarChange(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </label>
            {form.avatarUrl && (
              <button
                type="button"
                onClick={removeAvatar}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
          {avatarError && <p className="w-full text-xs font-semibold text-red-700">{avatarError}</p>}
        </div>

        <div className="rounded-2xl bg-[#f0f4f9] p-4">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={form.ghostMode}
              onChange={(e) => setForm({ ...form, ghostMode: e.target.checked })}
              className="mt-1"
            />
            <div>
              <span className="text-sm font-semibold text-[#1f1f1f]">
                Ghost Mode (100% Hidden from Members Directory)
              </span>
              <p className="text-xs text-[#444746]">
                When enabled, your profile does not appear in the Members Directory. You can still
                read forums, vote in polls, and attend meetings.
              </p>
            </div>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Display Name (nickname or first name)
            </label>
            <input
              required
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Country / Nationality (Flag)
            </label>
            <div className="mt-1 flex items-center gap-2">
              <CountryFlag code={form.countryCode} className="h-5 w-7" />
              <select
                aria-label="Country"
                value={form.countryCode ?? ""}
                onChange={(e) => setForm({ ...form, countryCode: e.target.value || null })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">Prefer not to say</option>
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <label className={`mt-1.5 flex items-center gap-1.5 text-xs ${form.countryCode ? "text-slate-600" : "text-slate-400"}`}>
              <input
                type="checkbox"
                disabled={!form.countryCode}
                checked={Boolean(form.countryCode) && form.showCountry}
                onChange={(e) => setForm({ ...form, showCountry: e.target.checked })}
              />
              <span>
                {form.countryCode
                  ? "Show country flag next to my name"
                  : "Select a country above to display a flag"}
              </span>
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Languages Spoken</label>
          <LanguageSelector
            value={form.languages ?? ""}
            onChange={(next) => setForm({ ...form, languages: next })}
          />
          <label className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={form.showLanguages}
              onChange={(e) => setForm({ ...form, showLanguages: e.target.checked })}
            />
            Show languages to approved members
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Short Bio</label>
          <textarea
            rows={2}
            value={form.bio ?? ""}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">WhatsApp Number</label>
            <input
              value={form.whatsapp ?? ""}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="+62 812..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <label className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={form.showWhatsapp}
                onChange={(e) => setForm({ ...form, showWhatsapp: e.target.checked })}
              />
              Show WhatsApp to approved members
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Shareable Contact Email
            </label>
            <input
              type="email"
              value={form.contactEmail ?? ""}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <label className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={form.showEmail}
                onChange={(e) => setForm({ ...form, showEmail: e.target.checked })}
              />
              Show email to approved members
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Home Group</label>
            <input
              value={form.homeGroup ?? ""}
              onChange={(e) => setForm({ ...form, homeGroup: e.target.value })}
              placeholder="e.g. Kemang Saturday"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <label className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={form.showHomeGroup}
                onChange={(e) => setForm({ ...form, showHomeGroup: e.target.checked })}
              />
              Show home group
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Sobriety Date</label>
            <input
              type="date"
              value={form.sobrietyDate ?? ""}
              onChange={(e) => setForm({ ...form, sobrietyDate: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <label className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={form.showSobrietyDate}
                onChange={(e) => setForm({ ...form, showSobrietyDate: e.target.checked })}
              />
              Show sobriety date
            </label>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#1f1f1f]">
                {t.settings.locationTitle}
              </h2>
              <p className="text-xs text-[#444746]">
                {t.settings.locationPrivacyNote}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {form.locationLat != null && form.locationLng != null && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${form.locationLat},${form.locationLng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#0b57d0] hover:bg-slate-100"
                >
                  Preview in Google Maps
                </a>
              )}
              {(form.locationArea || form.locationAddress || form.locationLat != null || form.locationLng != null) && (
                <button
                  type="button"
                  data-testid="clear-location-btn"
                  onClick={() =>
                    setForm({
                      ...form,
                      locationArea: null,
                      locationAddress: null,
                      locationLat: null,
                      locationLng: null,
                    })
                  }
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#444746] hover:bg-slate-100"
                >
                  {t.settings.clearLocationBtn}
                </button>
              )}
            </div>
          </div>

          <MapPinPicker
            lat={form.locationLat != null ? String(form.locationLat) : ""}
            lng={form.locationLng != null ? String(form.locationLng) : ""}
            onChange={(nextLat, nextLng) => {
              const pLat = nextLat.trim() !== "" && !Number.isNaN(Number(nextLat)) ? Number(nextLat) : null;
              const pLng = nextLng.trim() !== "" && !Number.isNaN(Number(nextLng)) ? Number(nextLng) : null;
              setForm((prev) => (prev ? { ...prev, locationLat: pLat, locationLng: pLng } : prev));
            }}
            onLocationDetails={(details) => {
              setForm((prev) =>
                prev
                  ? {
                      ...prev,
                      locationAddress: details.address ?? prev.locationAddress,
                      locationArea: details.area ?? prev.locationArea,
                    }
                  : prev
              );
            }}
            defaultSearch={form.locationArea ?? ""}
            label="Pin Your Location (Private)"
          />

          {form.locationAddress && (
            <p className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-[11px] text-[#444746]">
              <span className="font-semibold text-[#1f1f1f]">{t.settings.privateAddressLabel}</span>{" "}
              {form.locationAddress}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {t.settings.locationAreaLabel}
            </label>
            <input
              aria-label={t.settings.locationAreaLabel}
              value={form.locationArea ?? ""}
              onChange={(e) => setForm({ ...form, locationArea: e.target.value || null })}
              placeholder={t.settings.locationAreaPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.showLocationArea}
              onChange={(e) => setForm({ ...form, showLocationArea: e.target.checked })}
            />
            <span>{t.settings.showLocationAreaLabel}</span>
          </label>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#f8fafc] p-4">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={form.available12Step}
              onChange={(e) => setForm({ ...form, available12Step: e.target.checked })}
            />
            <span>{t.settings.available12StepLabel}</span>
          </label>

          <div className="space-y-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                data-testid="settings-available-to-sponsor"
                checked={Boolean(form.availableToSponsor)}
                onChange={(e) =>
                  setForm({ ...form, availableToSponsor: e.target.checked })
                }
              />
              <span>{t.settings.availableToSponsorLabel}</span>
            </label>
            <p className="pl-5 text-[11px] text-[#444746]">
              {t.settings.availableToSponsorHelper}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-[#0b57d0] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Privacy Settings"}
          </button>
          {saved && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Settings saved
            </span>
          )}
          {saveError && (
            <span className="text-xs font-medium text-red-600">{saveError}</span>
          )}
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setPwMsg("");
          const res = await fetch("/api/auth/password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currentPassword, newPassword }),
          });
          const data = (await res.json()) as { error?: string };
          if (!res.ok) {
            setPwMsg(data.error || "Could not update password.");
          } else {
            setPwMsg("Password updated.");
            setCurrentPassword("");
            setNewPassword("");
          }
        }}
        className="mt-6 space-y-3 border-t border-slate-200 pt-5"
      >
        <h2 className="text-sm font-bold text-slate-900">Change Password</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="password"
            aria-label="Current password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="password"
            aria-label="New password"
            placeholder="New password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-full bg-[#1f1f1f] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Update Password
          </button>
          {pwMsg && (
            <span className="text-xs font-medium text-[#0b57d0]" data-testid="password-msg">
              {pwMsg}
            </span>
          )}
        </div>
      </form>

      {/* One-Click Self-Delete */}
      <div className="mt-6 space-y-3 rounded-2xl border border-red-200 bg-red-50/60 p-4">
        <h2 className="text-sm font-bold text-red-900">Delete My Account &amp; Encrypted Media</h2>
        <p className="text-xs text-red-800">
          Permanently removes your profile, private photo/video albums, and all encrypted media files.
          Type <strong>DELETE</strong> to confirm.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label="Type DELETE to confirm"
            placeholder="Type DELETE"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            className="w-40 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs"
          />
          <button
            type="button"
            disabled={deleteConfirm !== "DELETE" || deleting}
            onClick={async () => {
              setDeleting(true);
              const res = await fetch("/api/auth/delete-account", { method: "DELETE" });
              if (res.ok) {
                router.push("/en");
                router.refresh();
              } else {
                setDeleting(false);
              }
            }}
            data-testid="delete-account-btn"
            className="rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
          >
            {deleting ? "Deleting..." : "Delete Account Permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}
