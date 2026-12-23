"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";

export function ContactForm({
  locale,
  defaultRegion = "jakarta",
}: {
  locale: Locale;
  defaultRegion?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [region, setRegion] = useState(defaultRegion);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, region, message, website }),
      });
      if (!res.ok) throw new Error("Failed");
      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h3 className="text-lg font-bold text-slate-900">
        {locale === "id" ? "Kirim Pesan Email" : "Send Us a Confidential Message"}
      </h3>
      <p className="text-xs text-slate-500">
        {locale === "id"
          ? "Semua pesan bersifat rahasia dan ditangani oleh relawan A.A."
          : "All messages are confidential and answered by A.A. volunteer trusted servants."}
      </p>

      {/* Hidden honeypot against spam bots */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {locale === "id" ? "Nama (boleh nama depan)" : "Name (first name is fine)"}
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">
          {locale === "id" ? "Wilayah" : "Area"}
        </label>
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="jakarta">Jakarta & Tangerang (BSD)</option>
          <option value="surabaya">Surabaya</option>
          <option value="loners">Loners / Other Islands</option>
          <option value="al-anon">Al-Anon Family Groups</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700">
          {locale === "id" ? "Pesan" : "Message"}
        </label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
      >
        {status === "sending"
          ? locale === "id"
            ? "Mengirim..."
            : "Sending..."
          : locale === "id"
          ? "Kirim Pesan"
          : "Send Message"}
      </button>

      {status === "sent" && (
        <p className="text-xs font-semibold text-emerald-700">
          {locale === "id"
            ? "Terima kasih! Pesan Anda telah diterima."
            : "Thank you — your message has been received."}
        </p>
      )}
      {status === "error" && (
        <p className="text-xs font-semibold text-red-700">
          {locale === "id"
            ? "Gagal mengirim pesan. Silakan hubungi nomor telepon di atas."
            : "Could not send message. Please call one of the phone numbers above."}
        </p>
      )}
    </form>
  );
}
