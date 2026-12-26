"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { MapPinPicker } from "@/components/MapPinPicker";
import { useLanguage } from "@/components/LanguageProvider";

export default function CommunityLoginPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [locationName, setLocationName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [sobrietyStartDate, setSobrietyStartDate] = useState("");
  const [availableToSponsor, setAvailableToSponsor] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      if (mode === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json()) as { error?: string; message?: string };
        if (!res.ok) {
          setError(data.error || "Unable to send reset email.");
          return;
        }
        setSuccessMsg(
          data.message ||
            "If an account exists for that email, a password reset link has been sent."
        );
        return;
      }

      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const parsedLat = lat.trim() !== "" && !Number.isNaN(Number(lat)) ? Number(lat) : null;
      const parsedLng = lng.trim() !== "" && !Number.isNaN(Number(lng)) ? Number(lng) : null;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { email, password }
            : {
                email,
                password,
                displayName,
                locationName: locationName.trim() || null,
                lat: parsedLat,
                lng: parsedLng,
                sobrietyStartDate: sobrietyStartDate || null,
                availableToSponsor,
              }
        ),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      router.push("/community");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafd] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm">
        <div className="text-center">
          <Link href="/en" className="text-xs font-medium text-[#0b57d0] hover:underline">
            ← Back to Public Site (aa-indonesia.org)
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/aa-logo.jpg"
            alt="AA Unity Service Recovery logo"
            className="mx-auto mt-3 h-14 w-14 rounded-full bg-white object-cover p-0.5 ring-1 ring-slate-200"
          />
          <h1 className="mt-2.5 text-2xl font-semibold text-[#1f1f1f]">
            A.A. Indonesia Fellowship
          </h1>
          <p className="mt-1 text-xs text-[#444746]">
            Open to anyone who wants to join. Profiles start <strong>100% anonymous</strong> by default.
          </p>
        </div>

        {mode === "forgot" ? (
          <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#f0f4f9] px-4 py-2.5">
            <span className="text-xs font-semibold text-[#1f1f1f]">Reset Password</span>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setSuccessMsg("");
              }}
              className="text-xs font-semibold text-[#0b57d0] hover:underline"
            >
              ← Back to Sign In
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-full bg-[#f0f4f9] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setSuccessMsg("");
              }}
              className={`rounded-full py-2 transition ${
                mode === "login" ? "bg-white text-[#0b57d0] shadow-xs" : "text-[#444746]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
                setSuccessMsg("");
              }}
              className={`rounded-full py-2 transition ${
                mode === "register" ? "bg-white text-[#0b57d0] shadow-xs" : "text-[#444746]"
              }`}
            >
              Register
            </button>
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#444746]">
                  Display Name (First name or nickname — stay anonymous)
                </label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. JakartaFriend"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#444746]">
                  Your Area / City (optional — helps show closest meetings)
                </label>
                <input
                  aria-label="Your Area / City"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="e.g. Kemang, Jakarta"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <MapPinPicker
                lat={lat}
                lng={lng}
                onChange={(nextLat, nextLng) => {
                  setLat(nextLat);
                  setLng(nextLng);
                }}
                defaultSearch={locationName}
                label="Pin Your Location (optional — to see closest meetings)"
              />
              <div>
                <label className="block text-xs font-semibold text-[#444746]">
                  Sobriety Start Date (optional — DD/MM/YYYY)
                </label>
                <input
                  type="date"
                  value={sobrietyStartDate}
                  onChange={(e) => setSobrietyStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-2 text-xs font-medium text-[#444746]">
                  <input
                    type="checkbox"
                    data-testid="register-available-to-sponsor"
                    checked={availableToSponsor}
                    onChange={(e) => setAvailableToSponsor(e.target.checked)}
                  />
                  <span>{t.settings.registerSponsorLabel}</span>
                </label>
                <p className="pl-5 text-[11px] text-slate-500">
                  {t.settings.registerSponsorNote}
                </p>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#444746]">
              Account Email (never shown publicly)
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#444746]">Password</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                      setSuccessMsg("");
                    }}
                    className="text-xs font-medium text-[#0b57d0] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2 pl-3 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-[#1f1f1f]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#0b57d0] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "forgot"
                ? "Send Reset Link"
                : mode === "login"
                  ? "Sign In"
                  : "Create Anonymous Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
