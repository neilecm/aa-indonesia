"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Reset token is missing or invalid. Please request a new reset link.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }
      setSuccess(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm">
      <div className="text-center">
        <Link href="/community/login" className="text-xs font-medium text-[#0b57d0] hover:underline">
          ← Back to Sign In
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/aa-logo.jpg"
          alt="AA Unity Service Recovery logo"
          className="mx-auto mt-3 h-14 w-14 rounded-full bg-white object-cover p-0.5 ring-1 ring-slate-200"
        />
        <h1 className="mt-2.5 text-2xl font-semibold text-[#1f1f1f]">Set New Password</h1>
        <p className="mt-1 text-xs text-[#444746]">
          Choose a new password (at least 8 characters) for your A.A. Indonesia account.
        </p>
      </div>

      {success ? (
        <div className="mt-6 space-y-4 text-center">
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
            Your password has been updated. You can now sign in with your new password.
          </div>
          <Link
            href="/community/login"
            className="inline-flex w-full items-center justify-center rounded-full bg-[#0b57d0] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0842a0]"
          >
            Go to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {!token && (
            <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              This link is missing a reset token. Please request a new password reset from the login page.
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#444746]">New Password</label>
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

          <div>
            <label className="block text-xs font-semibold text-[#444746]">Confirm Password</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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

          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-full bg-[#0b57d0] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0842a0] disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafd] px-4 py-10">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 text-center text-xs text-[#444746] shadow-sm">
            Loading...
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
