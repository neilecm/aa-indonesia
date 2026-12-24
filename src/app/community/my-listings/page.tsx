"use client";

import { useCallback, useEffect, useState } from "react";
import { JoinZoomButton } from "@/components/JoinZoomButton";
import { MapPinPicker } from "@/components/MapPinPicker";
import {
  MediaAttachmentFields,
  type UploadedMediaResult,
} from "@/components/MediaAttachmentFields";
import { COUNTRY_OPTIONS, CountryFlag, LanguagePills } from "@/components/CountryFlag";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/components/LanguageProvider";
import { STALE_LISTING_DAYS } from "@/lib/listings";

function getExpiryBadge(lastConfirmedAt: string): string | null {
  const days = Math.floor((Date.now() - new Date(lastConfirmedAt).getTime()) / 86400000);
  if (days >= STALE_LISTING_DAYS) return "Expired — click Still active to republish";
  if (days >= STALE_LISTING_DAYS - 15) return "Expiring soon — click Still active";
  return null;
}

function formatCityLabel(slug: string, list: { slug: string; name: string }[]): string {
  const match = list.find((r) => r.slug === slug);
  if (match) return match.name;
  return slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

interface FormFeedback {
  text: string;
  isError: boolean;
}

interface Region {
  slug: string;
  name: string;
}
interface MyMeeting {
  id: string;
  title: string;
  city: string;
  dayOfWeek: number;
  time24: string;
  format: string;
  accessType: string;
  venueName: string | null;
  address: string | null;
  entryNotes: string | null;
  contactNote: string | null;
  lat: number | null;
  lng: number | null;
  imageUrl: string | null;
  isPaused: boolean;
  isVerified: boolean;
  isHiddenByReport: boolean;
  lastConfirmedAt: string;
  zoomUrl: string | null;
  zoomMeetingId: string | null;
  zoomPasscode: string | null;
}
interface MyContact {
  id: string;
  firstName: string;
  region: string;
  locationName: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  email: string | null;
  languages: string;
  countryCode: string | null;
  notes: string | null;
  audience: string;
  showPhonePublic: boolean;
  showEmailPublic: boolean;
  isVerified: boolean;
  isHiddenByReport: boolean;
  lastConfirmedAt: string;
}

const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BUILTIN: Region[] = [
  { slug: "jakarta", name: "Jakarta" },
  { slug: "tangerang", name: "BSD - Tangerang" },
  { slug: "surabaya", name: "Surabaya" },
  { slug: "jakarta-alanon", name: "Jakarta (Al-Anon)" },
  { slug: "bali-alanon", name: "Bali (Al-Anon)" },
];
const CONTACT_REGIONS: Region[] = [
  { slug: "jakarta", name: "Jakarta" },
  { slug: "surabaya", name: "Surabaya" },
  { slug: "loners", name: "Loner (outside main cities)" },
  { slug: "al-anon", name: "Al-Anon" },
];

const input = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";
const labelCls = "mb-1 block text-xs font-semibold text-[#1f1f1f]";
const btn = "rounded-xl bg-[#0b57d0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0842a0] disabled:opacity-50";
const pill =
  "rounded-full bg-[#f0f4f9] px-3 py-1 text-xs font-medium text-[#1f1f1f] hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50";

const EMPTY_MEETING = {
  title: "",
  city: "jakarta",
  dayOfWeek: 0,
  time24: "20:00",
  format: "ZOOM",
  accessType: "OPEN",
  venueName: "",
  address: "",
  entryNotes: "",
  contactNote: "",
  lat: "",
  lng: "",
  zoomUrl: "",
  zoomMeetingId: "",
  zoomPasscode: "",
  imageUrl: "",
};

const EMPTY_CONTACT = {
  firstName: "",
  region: "loners",
  audience: "GENERAL",
  locationName: "",
  lat: "",
  lng: "",
  phone: "",
  email: "",
  languages: "English",
  countryCode: "",
  notes: "",
  showPhonePublic: true,
  showEmailPublic: true,
};

export default function MyListingsPage() {
  const { locale: lang } = useLanguage();
  const [regions, setRegions] = useState<Region[]>(BUILTIN);
  const [meetings, setMeetings] = useState<MyMeeting[]>([]);
  const [contacts, setContacts] = useState<MyContact[]>([]);
  const [msg, setMsg] = useState("");
  const [regionFeedback, setRegionFeedback] = useState<FormFeedback | null>(null);
  const [meetingFeedback, setMeetingFeedback] = useState<FormFeedback | null>(null);
  const [contactFeedback, setContactFeedback] = useState<FormFeedback | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowFeedback, setRowFeedback] = useState<Record<string, FormFeedback>>({});

  const [newRegion, setNewRegion] = useState("");
  const [m, setM] = useState(EMPTY_MEETING);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploadedMedia, setUploadedMedia] =
    useState<UploadedMediaResult | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [editingMeetingId, setEditingMeetingId] = useState<string | null>(null);

  const [c, setC] = useState(EMPTY_CONTACT);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);

  const DAYS = lang === "id" ? DAYS_ID : DAYS_EN;

  const load = useCallback(async () => {
    const [r, mm, cc] = await Promise.all([
      fetch("/api/regions", { cache: "no-store" }).then((x) => x.json()),
      fetch("/api/meetings?mine=1", { cache: "no-store" }).then((x) => x.json()),
      fetch("/api/contacts?mine=1", { cache: "no-store" }).then((x) => x.json()),
    ]);
    const extra = ((r.regions ?? []) as Region[]).filter((x) => !BUILTIN.some((b) => b.slug === x.slug));
    setRegions([...BUILTIN, ...extra]);
    setMeetings(mm.meetings ?? []);
    setContacts(cc.contacts ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function addRegion(e: React.FormEvent) {
    e.preventDefault();
    setRegionFeedback(null);
    const res = await fetch("/api/regions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newRegion }),
    });
    const d = await res.json();
    if (!res.ok) {
      setRegionFeedback({ text: d.error ?? "Could not add hometown.", isError: true });
      return;
    }
    setRegionFeedback({ text: `Hometown "${d.region.name}" is available.`, isError: false });
    setNewRegion("");
    setM((p) => ({ ...p, city: d.region.slug }));
    await load();
  }

  async function saveMeeting(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingMedia) return;
    setMeetingFeedback(null);
    const finalImageUrl =
      uploadedMedia?.url || m.imageUrl.trim() || undefined;

    const parsedLat = m.lat.trim() !== "" && !Number.isNaN(Number(m.lat)) ? Number(m.lat) : null;
    const parsedLng = m.lng.trim() !== "" && !Number.isNaN(Number(m.lng)) ? Number(m.lng) : null;
    const payload = {
      title: m.title,
      city: m.city,
      dayOfWeek: Number(m.dayOfWeek),
      time24: m.time24,
      format: m.format,
      accessType: m.accessType,
      venueName: m.venueName,
      address: m.address,
      entryNotes: m.entryNotes,
      contactNote: m.contactNote,
      lat: parsedLat,
      lng: parsedLng,
      zoomUrl: m.zoomUrl,
      zoomMeetingId: m.zoomMeetingId,
      zoomPasscode: m.zoomPasscode,
      imageUrl: finalImageUrl,
    };

    const url = editingMeetingId ? `/api/meetings/${editingMeetingId}` : "/api/meetings";
    const method = editingMeetingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      setMeetingFeedback({ text: d.error ?? "Could not save meeting.", isError: true });
      return;
    }
    setMeetingFeedback({
      text: editingMeetingId ? "Meeting updated." : "Meeting published.",
      isError: false,
    });
    setEditingMeetingId(null);
    setM(EMPTY_MEETING);
    setPhotoFile(null);
    setUploadedMedia(null);
    await load();
  }

  function startEditMeeting(x: MyMeeting) {
    setMeetingFeedback(null);
    setEditingMeetingId(x.id);
    setPhotoFile(null);
    setUploadedMedia(null);
    setM({
      title: x.title,
      city: x.city,
      dayOfWeek: x.dayOfWeek,
      time24: x.time24,
      format: x.format,
      accessType: x.accessType ?? "OPEN",
      venueName: x.venueName ?? "",
      address: x.address ?? "",
      entryNotes: x.entryNotes ?? "",
      contactNote: x.contactNote ?? "",
      lat: x.lat != null ? String(x.lat) : "",
      lng: x.lng != null ? String(x.lng) : "",
      zoomUrl: x.zoomUrl ?? "",
      zoomMeetingId: x.zoomMeetingId ?? "",
      zoomPasscode: x.zoomPasscode ?? "",
      imageUrl: x.imageUrl ?? "",
    });
  }

  async function saveContact(e: React.FormEvent) {
    e.preventDefault();
    setContactFeedback(null);
    const url = editingContactId ? `/api/contacts/${editingContactId}` : "/api/contacts";
    const method = editingContactId ? "PATCH" : "POST";
    const payload = {
      ...c,
      lat: c.lat.trim() !== "" && !Number.isNaN(Number(c.lat)) ? Number(c.lat) : null,
      lng: c.lng.trim() !== "" && !Number.isNaN(Number(c.lng)) ? Number(c.lng) : null,
    };
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      setContactFeedback({ text: d.error ?? "Could not save contact.", isError: true });
      return;
    }
    setContactFeedback({
      text: editingContactId ? "Contact updated." : "Contact published.",
      isError: false,
    });
    setEditingContactId(null);
    setC(EMPTY_CONTACT);
    await load();
  }

  function startEditContact(x: MyContact) {
    setEditingContactId(x.id);
    setC({
      firstName: x.firstName,
      region: x.region,
      audience: x.audience,
      locationName: x.locationName ?? "",
      lat: x.lat != null ? String(x.lat) : "",
      lng: x.lng != null ? String(x.lng) : "",
      phone: x.phone ?? "",
      email: x.email ?? "",
      languages: x.languages,
      countryCode: x.countryCode ?? "",
      notes: x.notes ?? "",
      showPhonePublic: x.showPhonePublic,
      showEmailPublic: x.showEmailPublic,
    });
  }

  async function confirmActive(type: "meetings" | "contacts", id: string) {
    if (busyId === id) return;
    setBusyId(id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const res = await fetch(`/api/${type}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        const errText = d.error ?? "Could not confirm active status.";
        setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = lang === "id" ? "Status aktif diperbarui." : "Confirmed still active.";
      const nowIso = new Date().toISOString();
      if (type === "meetings") {
        setMeetings((prev) =>
          prev.map((item) => (item.id === id ? { ...item, lastConfirmedAt: nowIso } : item))
        );
      } else {
        setContacts((prev) =>
          prev.map((item) => (item.id === id ? { ...item, lastConfirmedAt: nowIso } : item))
        );
      }
      setRowFeedback((prev) => ({ ...prev, [id]: { text: okText, isError: false } }));
      setMsg(okText);
      await load();
    } catch {
      const errText = "Network error. Please try again.";
      setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  async function removeMeeting(id: string) {
    if (busyId === id) return;
    setBusyId(id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const res = await fetch(`/api/meetings/${id}`, { method: "DELETE" });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        const errText = d.error ?? "Could not remove meeting.";
        setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = lang === "id" ? "Pertemuan dihapus." : "Meeting removed.";
      setMeetings((prev) => prev.filter((item) => item.id !== id));
      if (editingMeetingId === id) {
        setEditingMeetingId(null);
        setM(EMPTY_MEETING);
        setPhotoFile(null);
        setUploadedMedia(null);
      }
      setMeetingFeedback({ text: okText, isError: false });
      setMsg(okText);
      await load();
    } catch {
      const errText = "Network error. Please try again.";
      setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  async function togglePause(x: MyMeeting) {
    if (busyId === x.id) return;
    setBusyId(x.id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[x.id];
      return next;
    });
    const nextPaused = !x.isPaused;
    try {
      const res = await fetch(`/api/meetings/${x.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaused: nextPaused }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        const errText = d.error ?? "Could not update meeting status.";
        setRowFeedback((prev) => ({ ...prev, [x.id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = nextPaused
        ? lang === "id" ? "Pertemuan dijeda." : "Meeting paused."
        : lang === "id" ? "Pertemuan diaktifkan kembali." : "Meeting resumed.";
      setMeetings((prev) =>
        prev.map((item) => (item.id === x.id ? { ...item, isPaused: nextPaused } : item))
      );
      setRowFeedback((prev) => ({ ...prev, [x.id]: { text: okText, isError: false } }));
      setMsg(okText);
      await load();
    } catch {
      const errText = "Network error. Please try again.";
      setRowFeedback((prev) => ({ ...prev, [x.id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  async function removeContact(id: string) {
    if (busyId === id) return;
    setBusyId(id);
    setRowFeedback((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        const errText = d.error ?? "Could not remove contact.";
        setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
        setMsg(errText);
        return;
      }
      const okText = lang === "id" ? "Kontak dihapus." : "Contact removed.";
      setContacts((prev) => prev.filter((item) => item.id !== id));
      if (editingContactId === id) {
        setEditingContactId(null);
        setC(EMPTY_CONTACT);
      }
      setContactFeedback({ text: okText, isError: false });
      setMsg(okText);
      await load();
    } catch {
      const errText = "Network error. Please try again.";
      setRowFeedback((prev) => ({ ...prev, [id]: { text: errText, isError: true } }));
      setMsg(errText);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1f1f1f]">
          {lang === "id" ? "Daftar Saya" : "My Listings"}
        </h1>
        <p className="mt-1 text-sm text-[#444746]">
          {lang === "id"
            ? "Tambah dan kelola pertemuan, kota asal, kontak Loner, Al-Anon, dan helpline Anda sendiri."
            : "Add and maintain your own meetings, hometown, Loner, Al-Anon and helpline contacts. You can edit, confirm, or remove your own listings anytime."}
        </p>
      </div>

      {msg && (
        <p role="status" data-testid="listing-msg" className="rounded-xl bg-[#f0f4f9] px-4 py-2 text-sm text-[#1f1f1f]">
          {msg}
        </p>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold">
          {lang === "id" ? "Tambah kota asal saya" : "Add my hometown"}
        </h2>
        <form onSubmit={addRegion} className="mt-3 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className={labelCls}>{lang === "id" ? "Nama kota *" : "Hometown name *"}</label>
              <input
                aria-label="Hometown name"
                className={input}
                placeholder={lang === "id" ? "mis. Bandung" : "e.g. Bandung"}
                value={newRegion}
                onChange={(e) => setNewRegion(e.target.value)}
                required
              />
            </div>
            <button className={btn} data-testid="add-region">
              {lang === "id" ? "Tambah kota" : "Add hometown"}
            </button>
          </div>
          {regionFeedback && (
            <p
              role={regionFeedback.isError ? "alert" : "status"}
              data-testid="region-msg"
              className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                regionFeedback.isError
                  ? "border border-red-200 bg-red-50 text-red-700"
                  : "border border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {regionFeedback.text}
            </p>
          )}
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">
            {editingMeetingId
              ? lang === "id" ? "Ubah pertemuan" : "Edit meeting"
              : lang === "id" ? "Tambah pertemuan" : "Add a meeting"}
          </h2>
          {editingMeetingId && (
            <button
              type="button"
              onClick={() => { setEditingMeetingId(null); setM(EMPTY_MEETING); setPhotoFile(null); }}
              className={pill}
            >
              {lang === "id" ? "Batal ubah" : "Cancel edit"}
            </button>
          )}
        </div>
        <form onSubmit={saveMeeting} className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelCls}>{lang === "id" ? "Nama pertemuan *" : "Meeting name *"}</label>
            <input aria-label="Meeting name" className={input} placeholder={lang === "id" ? "mis. Kemang Evening" : "e.g. Kemang Evening"} value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Kota / wilayah *" : "City / area *"}</label>
            <select aria-label="Hometown" className={input} value={m.city} onChange={(e) => setM({ ...m, city: e.target.value })}>
              {regions.map((r) => (
                <option key={r.slug} value={r.slug}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Format *" : "Format *"}</label>
            <select aria-label="Format" className={input} value={m.format} onChange={(e) => setM({ ...m, format: e.target.value })}>
              <option value="ZOOM">Zoom</option>
              <option value="IN_PERSON">{lang === "id" ? "Tatap muka" : "In person"}</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Tipe akses *" : "Access type *"}</label>
            <select aria-label="Access type" className={input} value={m.accessType} onChange={(e) => setM({ ...m, accessType: e.target.value })}>
              <option value="OPEN">{lang === "id" ? "Terbuka (Open)" : "Open"}</option>
              <option value="CLOSED">{lang === "id" ? "Tertutup (Closed)" : "Closed"}</option>
              <option value="WOMEN">{lang === "id" ? "Khusus Wanita" : "Women"}</option>
              <option value="MEN">{lang === "id" ? "Khusus Pria" : "Men"}</option>
              <option value="BEGINNERS">{lang === "id" ? "Pemula" : "Beginners"}</option>
              <option value="BIG_BOOK">Big Book</option>
              <option value="STEP_STUDY">Step Study</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Hari *" : "Day *"}</label>
            <select aria-label="Day" className={input} value={m.dayOfWeek} onChange={(e) => setM({ ...m, dayOfWeek: Number(e.target.value) })}>
              {DAYS.map((d, i) => (
                <option key={d} value={i}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Waktu *" : "Time *"}</label>
            <input aria-label="Time" type="time" className={input} value={m.time24} onChange={(e) => setM({ ...m, time24: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Nama tempat" : "Venue"}</label>
            <input aria-label="Venue" className={input} placeholder={lang === "id" ? "mis. KOI Kemang" : "e.g. KOI Kemang"} value={m.venueName} onChange={(e) => setM({ ...m, venueName: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Alamat" : "Address"}</label>
            <input aria-label="Address" className={input} placeholder={lang === "id" ? "mis. Jl. Kemang Raya No. 72" : "e.g. Jl. Kemang Raya No. 72"} value={m.address} onChange={(e) => setM({ ...m, address: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Catatan masuk / ruangan" : "Entry / room notes"}</label>
            <input aria-label="Entry notes" className={input} placeholder={lang === "id" ? "mis. Lantai 2" : "e.g. 2nd floor"} value={m.entryNotes} onChange={(e) => setM({ ...m, entryNotes: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Catatan kontak" : "Contact note"}</label>
            <input aria-label="Contact note" className={input} placeholder={lang === "id" ? "mis. Tanya staf tentang AA" : "e.g. Ask staff for AA"} value={m.contactNote} onChange={(e) => setM({ ...m, contactNote: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <MapPinPicker
              lat={m.lat}
              lng={m.lng}
              onChange={(lat, lng) => setM({ ...m, lat, lng })}
              defaultSearch={[m.venueName, m.address, m.city].filter(Boolean).join(", ")}
              label={lang === "id" ? "Pin Lokasi Google Maps (Cari alamat atau klik peta)" : "Google Maps Location Pin (Search address or click map to drop pin)"}
            />
          </div>
          {m.format !== "IN_PERSON" && (
            <>
              <div className="sm:col-span-2">
                <label className={labelCls}>Zoom link</label>
                <input aria-label="Zoom link" className={input} placeholder="https://zoom.us/j/... (optional if you give an ID)" value={m.zoomUrl} onChange={(e) => setM({ ...m, zoomUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Zoom meeting ID</label>
                <input aria-label="Zoom ID" className={input} placeholder="e.g. 584 915 6641" value={m.zoomMeetingId} onChange={(e) => setM({ ...m, zoomMeetingId: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Passcode</label>
                <input aria-label="Zoom passcode" className={input} placeholder="e.g. 120120" value={m.zoomPasscode} onChange={(e) => setM({ ...m, zoomPasscode: e.target.value })} />
              </div>
            </>
          )}
          <div className="sm:col-span-2">
            <MediaAttachmentFields
              file={photoFile}
              onFileChange={setPhotoFile}
              url={m.imageUrl}
              onUrlChange={(val) => setM({ ...m, imageUrl: val })}
              uploadLabel={lang === "id" ? "Unggah foto tempat (opsional)" : "Upload venue photo (optional)"}
              uploadedMedia={uploadedMedia}
              onUploadedChange={setUploadedMedia}
              onUploadingChange={setIsUploadingMedia}
              compact
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            {meetingFeedback && (
              <p
                role={meetingFeedback.isError ? "alert" : "status"}
                data-testid="meeting-msg"
                className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                  meetingFeedback.isError
                    ? "border border-red-200 bg-red-50 text-red-700"
                    : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {meetingFeedback.text}
              </p>
            )}
            <button className={btn} data-testid="add-meeting" disabled={isUploadingMedia}>
              {isUploadingMedia
                ? lang === "id" ? "Mengunggah media..." : "Uploading media..."
                : editingMeetingId
                  ? lang === "id" ? "Simpan perubahan" : "Save changes"
                  : lang === "id" ? "Terbitkan pertemuan" : "Publish meeting"}
            </button>
          </div>
        </form>
        <ul className="mt-4 divide-y divide-slate-100" data-testid="my-meetings">
          {meetings.length === 0 && (
            <li className="py-2 text-sm text-[#444746]">
              {lang === "id"
                ? "Anda belum menerbitkan pertemuan. Gunakan formulir di atas untuk menambahkan."
                : "You haven't published any meetings yet. Use the form above to add one."}
            </li>
          )}
          {meetings.map((x) => (
            <li key={x.id} className="space-y-2 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <span>{x.title}{x.isPaused ? " (paused)" : ""}</span>
                    {x.isVerified && (
                      <span className="rounded-full bg-[#e8f0fe] px-2 py-0.5 text-[11px] font-medium text-[#0b57d0]">
                        Verified
                      </span>
                    )}
                    {x.isHiddenByReport && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700">
                        Hidden for review
                      </span>
                    )}
                    {getExpiryBadge(x.lastConfirmedAt) && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        {getExpiryBadge(x.lastConfirmedAt)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#444746]">
                    {DAYS[x.dayOfWeek]} {x.time24} - {formatCityLabel(x.city, regions)} • Confirmed{" "}
                    {new Date(x.lastConfirmedAt).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" })}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {x.format !== "IN_PERSON" && Boolean(x.zoomUrl || x.zoomMeetingId) && (
                    <JoinZoomButton meetingTitle={x.title} format={x.format} zoomUrl={x.zoomUrl} zoomMeetingId={x.zoomMeetingId} />
                  )}
                  <button type="button" disabled={busyId === x.id} onClick={() => startEditMeeting(x)} className={pill} data-testid="edit-meeting">
                    {lang === "id" ? "Ubah" : "Edit"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => confirmActive("meetings", x.id)} className={pill} data-testid="confirm-meeting">
                    {lang === "id" ? "Masih aktif" : "Still active"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => togglePause(x)} className={pill} data-testid="toggle-pause-meeting">
                    {x.isPaused ? (lang === "id" ? "Aktifkan" : "Resume") : (lang === "id" ? "Jeda" : "Pause")}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => removeMeeting(x.id)} className={pill} data-testid="remove-meeting">
                    {lang === "id" ? "Hapus" : "Remove"}
                  </button>
                </div>
              </div>
              {rowFeedback[x.id] && (
                <p
                  role={rowFeedback[x.id].isError ? "alert" : "status"}
                  data-testid={`meeting-row-msg-${x.id}`}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                    rowFeedback[x.id].isError
                      ? "border border-red-200 bg-red-50 text-red-700"
                      : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {rowFeedback[x.id].text}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">
            {editingContactId
              ? lang === "id" ? "Ubah kontak" : "Edit contact"
              : lang === "id" ? "Tambah kontak Loner, Al-Anon, atau helpline" : "Add a Loner, Al-Anon, or helpline contact"}
          </h2>
          {editingContactId && (
            <button
              type="button"
              onClick={() => { setEditingContactId(null); setC(EMPTY_CONTACT); }}
              className={pill}
            >
              {lang === "id" ? "Batal ubah" : "Cancel edit"}
            </button>
          )}
        </div>
        <form onSubmit={saveContact} className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{lang === "id" ? "Nama panggilan / inisial *" : "First name or alias *"}</label>
            <input aria-label="First name" className={input} placeholder={lang === "id" ? "mis. Alex" : "e.g. Alex"} value={c.firstName} onChange={(e) => setC({ ...c, firstName: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Jenis / wilayah kontak" : "Listing type / Area"}</label>
            <select aria-label="Contact type" className={input} value={c.region} onChange={(e) => setC({ ...c, region: e.target.value })}>
              {CONTACT_REGIONS.concat(regions.filter((r) => !BUILTIN.some((b) => b.slug === r.slug))).map((r) => (
                <option key={r.slug} value={r.slug}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Nomor WhatsApp" : "WhatsApp phone"}</label>
            <input aria-label="Phone" className={input} placeholder="e.g. +62..." value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Email (optional)</label>
            <input aria-label="Email" type="email" className={input} placeholder="e.g. name@example.com" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Siapa yang dapat menghubungi" : "Who can contact"}</label>
            <select aria-label="Audience" className={input} value={c.audience} onChange={(e) => setC({ ...c, audience: e.target.value })}>
              <option value="GENERAL">{lang === "id" ? "Umum" : "Everyone"}</option>
              <option value="MEN">{lang === "id" ? "Pria" : "Men"}</option>
              <option value="WOMEN">{lang === "id" ? "Wanita" : "Women"}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Bendera negara (opsional)" : "Country flag (optional)"}</label>
            <select aria-label="Country" className={input} value={c.countryCode} onChange={(e) => setC({ ...c, countryCode: e.target.value })}>
              <option value="">{lang === "id" ? "Pilih negara" : "Select a country"}</option>
              {COUNTRY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.name} ({opt.code})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{lang === "id" ? "Bahasa yang digunakan" : "Languages Spoken"}</label>
            <LanguageSelector
              value={c.languages}
              onChange={(next) => setC({ ...c, languages: next })}
              placeholder={lang === "id" ? "Tambah bahasa baru (mis. Italia)" : "Add new language (e.g. Italian, Thai)"}
              addLabel={lang === "id" ? "Tambah" : "Add"}
            />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Kota / wilayah (opsional)" : "City / area (optional)"}</label>
            <input aria-label="Contact location" className={input} placeholder={lang === "id" ? "Kota / lokasi (mis. Sumbawa, Kemang)" : "e.g. Sumbawa, Kemang"} value={c.locationName} onChange={(e) => setC({ ...c, locationName: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>{lang === "id" ? "Catatan singkat (opsional)" : "Short notes (optional)"}</label>
            <input aria-label="Notes" className={input} placeholder={lang === "id" ? "mis. Hubungi setelah jam 6 sore" : "e.g. Call after 6 PM or text first"} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <MapPinPicker
              lat={c.lat}
              lng={c.lng}
              onChange={(lat, lng) => setC({ ...c, lat, lng })}
              label={lang === "id" ? "Pin Lokasi Google Maps Kontak (opsional)" : "Contact Google Maps Pin (optional)"}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-[#444746]">
                <input
                  type="checkbox"
                  checked={c.showPhonePublic}
                  onChange={(e) => setC({ ...c, showPhonePublic: e.target.checked })}
                />
                <span>{lang === "id" ? "Tampilkan nomor ke pengunjung umum" : "Show phone to public visitors"}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#444746]">
                <input
                  type="checkbox"
                  checked={c.showEmailPublic}
                  onChange={(e) => setC({ ...c, showEmailPublic: e.target.checked })}
                />
                <span>{lang === "id" ? "Tampilkan email ke pengunjung umum" : "Show email to public visitors"}</span>
              </label>
            </div>
            <p className="text-[11px] text-slate-500">
              {lang === "id"
                ? "Jika tidak dicentang, nomor atau email Anda akan tampil sebagai 'Khusus anggota' bagi pengunjung yang belum masuk."
                : "When unchecked, your phone or email shows as 'Members only' to logged-out visitors."}
            </p>
          </div>
          <div className="space-y-2 sm:col-span-2">
            {contactFeedback && (
              <p
                role={contactFeedback.isError ? "alert" : "status"}
                data-testid="contact-msg"
                className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                  contactFeedback.isError
                    ? "border border-red-200 bg-red-50 text-red-700"
                    : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {contactFeedback.text}
              </p>
            )}
            <button className={btn} data-testid="add-contact">
              {editingContactId
                ? lang === "id" ? "Simpan kontak" : "Save contact"
                : lang === "id" ? "Terbitkan kontak" : "Publish contact"}
            </button>
          </div>
        </form>
        <ul className="mt-4 divide-y divide-slate-100" data-testid="my-contacts">
          {contacts.length === 0 && (
            <li className="py-2 text-sm text-[#444746]">
              {lang === "id"
                ? "Anda belum menambahkan kontak Loner, Al-Anon, atau helpline."
                : "You haven't added any Loner, Al-Anon, or helpline contacts yet."}
            </li>
          )}
          {contacts.map((x) => (
            <li key={x.id} className="space-y-2 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <CountryFlag code={x.countryCode} />
                    <span>{x.firstName} - {x.region}</span>
                    <LanguagePills languages={x.languages} />
                    {x.isHiddenByReport && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700">
                        Hidden for review
                      </span>
                    )}
                    {getExpiryBadge(x.lastConfirmedAt) && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        {getExpiryBadge(x.lastConfirmedAt)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#444746]">
                    Phone: {x.showPhonePublic ? "Public" : "Members only"} • Email:{" "}
                    {x.showEmailPublic ? "Public" : "Members only"}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" disabled={busyId === x.id} onClick={() => startEditContact(x)} className={pill} data-testid="edit-contact">
                    {lang === "id" ? "Ubah" : "Edit"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => confirmActive("contacts", x.id)} className={pill} data-testid="confirm-contact">
                    {lang === "id" ? "Masih aktif" : "Still active"}
                  </button>
                  <button type="button" disabled={busyId === x.id} onClick={() => removeContact(x.id)} className={pill} data-testid="remove-contact">
                    {lang === "id" ? "Hapus" : "Remove"}
                  </button>
                </div>
              </div>
              {rowFeedback[x.id] && (
                <p
                  role={rowFeedback[x.id].isError ? "alert" : "status"}
                  data-testid={`contact-row-msg-${x.id}`}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                    rowFeedback[x.id].isError
                      ? "border border-red-200 bg-red-50 text-red-700"
                      : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {rowFeedback[x.id].text}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
